const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(path, dependencies) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  new Function('exports', 'require', 'process', outputText)(exports, name => dependencies[name], {
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://database.example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fake' },
  });
  return exports;
}

test('uses the archived data, preserves the event identifier and reports a retry outcome', async () => {
  const job = {
    id: 'job-1', request_id: 'request-1', reference: 'REN-TEST',
    notification_type: 'reservation_payment', attempts: 1,
  };
  const archive = {
    request_type: 'reservation_payment', source_id: job.request_id, reference: job.reference,
    created_at: '2026-12-07T10:00:00Z',
    form_data: {
      listing: { title: 'Piso de prueba', monthlyRent: 1000, city: 'Madrid' },
      reservationFee: 666.67, firstName: 'Ana', lastName: 'Prueba',
      monthlyIncome: 0, hasPets: false, desiredMoveInDate: '2099-01-01', message: 'Nota',
    },
  };
  const outcomes = [];
  const messages = [];
  let claimed = false;
  const db = {
    async rpc(name, args) {
      if (name === 'finish_reservation_notification') {
        outcomes.push(args);
        return { data: true };
      }
      if (claimed) return { data: [] };
      claimed = true;
      return { data: [job] };
    },
    from(table) {
      assert.equal(table, 'request_submissions');
      const filters = {};
      return {
        select() { return this; },
        eq(field, value) { filters[field] = value; return this; },
        async maybeSingle() {
          assert.deepEqual(filters, { reference: job.reference, source_id: job.request_id, request_type: job.notification_type });
          return { data: archive };
        },
      };
    },
  };
  const email = load('lib/notifications/reservation.ts', {
    '../utils/site-url': { getSiteUrl: () => 'https://casavivienda.example.invalid' },
    '../utils/format': { formatPrice: amount => `${amount} EUR` },
  });
  const worker = load('lib/notifications/queue.ts', {
    '@supabase/supabase-js': { createClient: () => db },
    './reservation': email,
    './resend': {
      getResendDiagnostics: () => ({ apiKeyConfigured: true }),
      sendAdminAlert: async (subject, details, options) => {
        messages.push({ subject, details, options });
        return messages.length === 1 ? { sent: false, reason: 'delivery_failed', providerCode: 'resend_timeout' } : { sent: true, providerId: 'provider-id' };
      },
    },
  }).processReservationNotifications;
  assert.deepEqual(await worker(), { accepted: 0, failed: 1, errors: 0 });
  assert.equal(messages.length, 1);
  assert.equal(messages[0].details['Importe de reserva'], '666.67 EUR');
  assert.equal(messages[0].details['Ingresos mensuales declarados'], '0 EUR');
  assert.equal(messages[0].details['Animales de compañía'], 'No');
  assert.equal(messages[0].details.Teléfono, undefined);
  assert.equal(messages[0].options.dossierUrl, 'https://casavivienda.example.invalid/admin/reservations?request=request-1');
  assert.deepEqual(outcomes[0], { job_id: 'job-1', attempt_number: 1, accepted: false, failure_code: 'delivery_failed' });

  // Simulate the database making the event available after the retry delay.
  claimed = false;
  job.attempts = 2;
  assert.deepEqual(await worker(), { accepted: 1, failed: 0, errors: 0 });
  assert.equal(messages[0].options.idempotencyKey, 'reservation-alert/job-1');
  assert.equal(messages[1].options.idempotencyKey, messages[0].options.idempotencyKey);
  assert.deepEqual(outcomes[1], { job_id: 'job-1', attempt_number: 2, accepted: true, failure_code: null });
});

test('customer jobs use the submitted address and current public bank settings for both workflows', async () => {
  const receipt = load('lib/notifications/receipt.ts', {
    '../utils/bank': load('lib/utils/bank.ts', {}),
    '../utils/constants': { CONTACT_EMAIL: 'contact@example.org' },
    '../utils/spanish-display': { spanishLabel: text => text },
  });
  const settings = { show_on_confirmations: true, beneficiary_name: 'Test', bank_name: 'Banco', iban: 'ES-TEST', bic: 'TESTBIC' };
  for (const bank of [null, { ...settings, show_on_confirmations: false }, { ...settings, iban: 'NL00 TEST' }]) {
    assert.equal(receipt.customerReceipt({}, bank).bank, null);
  }
  const jobs = ['viewing', 'reservation_payment'].map(type => ({
    audience: 'customer', notification_type: type, reference: type, id: type, attempts: 1,
  }));
  const messages = [];
  const db = {
    async rpc(name) {
      if (name === 'finish_reservation_notification') return { data: true };
      return { data: jobs.splice(0, 1) };
    },
    from(table) {
      let reference;
      return {
        select() { return this; },
        eq(key, value) { if (key === 'reference') reference = value; return this; },
        async maybeSingle() {
          if (table === 'bank_settings') return { data: settings };
          return { data: { reference, request_type: reference, created_at: '2026-12-22T10:00:00Z',
            form_data: { email: reference + '@example.org', reservationFee: 666.67, monthlyIncome: 9999, message: 'private' } } };
        },
      };
    },
  };
  const worker = load('lib/notifications/queue.ts', {
    '@supabase/supabase-js': { createClient: () => db },
    './reservation': load('lib/notifications/reservation.ts', { '../utils/format': { formatPrice: String } }),
    './receipt': receipt,
    './resend': {
      getResendDiagnostics: () => ({ apiKeyConfigured: true, recipientsConfigured: false }),
      sendCustomerReceipt: async (...args) => { messages.push(args); return { sent: true, providerId: 'ok' }; },
    },
  });
  assert.deepEqual(await worker.processReservationNotifications(), { accepted: 2, failed: 0, errors: 0 });
  assert.equal(messages.length, 2);
  for (const [to, ref, summary, bank, key] of messages) {
    assert.equal(to, ref + '@example.org');
    assert.equal(summary['Importe de reserva'], '666.67');
    assert.doesNotMatch(JSON.stringify(summary), /9999|private/);
    assert.equal(bank.IBAN, settings.iban);
    assert.equal(bank['Referencia que debe indicarse'], ref);
    assert.equal(key, 'reservation-receipt/' + ref);
  }
});
