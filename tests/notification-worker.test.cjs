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
