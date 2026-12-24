const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const moduleOptions = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true };
const pdf = {};
new Function('exports', 'require', ts.transpileModule(fs.readFileSync('lib/notifications/receipt-pdf.ts', 'utf8'), {
  compilerOptions: moduleOptions,
}).outputText)(pdf, require);

const env = {
  RESEND_API_KEY: 'test-only-key',
  RESEND_FROM_EMAIL: 'reservas@casavivienda.space',
  ALERT_EMAIL: 'admin@example.com; ADMIN@example.com',
};

function load(send, overrides = {}, signal = AbortSignal) {
  const translations = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/utils/spanish-display.ts', 'utf8'), {
    compilerOptions: moduleOptions,
  }).outputText, translations);
  const context = {
    exports: {},
    process: { env: { ...env, ...overrides } },
    AbortSignal: signal,
    require: name => name === '../utils/constants' ? { CONTACT_EMAIL: 'contact@example.org' } : name === './receipt-pdf' ? pdf : name === '../utils/spanish-display' ? translations.exports : {
      Resend: class {
        constructor(key, options) {
          assert.equal(key, env.RESEND_API_KEY);
          assert.equal(options.baseUrl, 'https://api.resend.com');
          this.emails = { send };
        }
      },
    },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/notifications/resend.ts', 'utf8'), {
    compilerOptions: moduleOptions,
  }).outputText, context);
  return context.exports;
}

test('sends the Spanish reservation template through Resend using the configured sender and recipient', async () => {
  const details = {
    Cliente: 'Ana de Prueba',
    'Fecha de solicitud': '7 de diciembre de 2026',
    'Contrato de trabajo': 'CDI',
    Mensaje: '<script>test</script>',
  };
  const options = {
    idempotencyKey: 'reservation-alert/job-1',
    dossierUrl: 'https://casavivienda.space/admin/reservations?request=job-1',
  };
  const messages = [];
  const { sendAdminAlert } = load(async (message, request) => {
    assert.equal(request.idempotencyKey, options.idempotencyKey);
    assert(request.signal instanceof AbortSignal);
    assert.equal(message.attachments, undefined);
    messages.push(JSON.stringify(message));
    assert.equal(message.replyTo, undefined);
    assert.equal(message.from, 'Casavivienda <reservas@casavivienda.space>');
    assert.equal(message.to.length, 1);
    assert.equal(message.to[0], 'admin@example.com');
    assert.match(message.text, /Contrato de trabajo: Contrato indefinido/);
    assert.match(message.text, /Abrir expediente/);
    assert.match(message.html, /lang="es"/);
    assert.match(message.html, /7 de diciembre de 2026/);
    assert(!message.html.includes('<script>'));
    return { data: { id: 'provider-id' }, error: null };
  });
  assert.equal((await sendAdminAlert('Nueva solicitud', details, options)).providerId, 'provider-id');
  await sendAdminAlert('Nueva solicitud', details, options);
  assert.equal(messages[0], messages[1], 'Retries must keep the same payload for an idempotency key');
});

test('skips sending and exposes only flags when the configuration is incomplete or invalid', async () => {
  const send = async () => assert.fail('Invalid configuration must not call Resend');
  const missing = load(send, { RESEND_API_KEY: '' });
  assert.equal(missing.getResendDiagnostics().apiKeyConfigured, false);
  assert.equal((await missing.sendAdminAlert('Test', {})).reason, 'not_configured');
  const invalid = load(send, { ALERT_EMAIL: 'invalid' });
  assert.equal(invalid.getResendDiagnostics().recipientsValid, false);
  assert.equal((await invalid.sendAdminAlert('Test', {})).reason, 'invalid_recipient');
  const from = load(send, { RESEND_FROM_EMAIL: 'casavivienda.space' });
  assert.equal(from.getResendDiagnostics().senderValid, false);
  assert.equal((await from.sendAdminAlert('Test', {})).reason, 'not_configured');
});

test('returns sanitized, actionable provider codes for rejected requests', async () => {
  for (const [statusCode, name, expected] of [
    [401, 'invalid_api_key', 'resend_auth'],
    [403, 'validation_error', 'resend_forbidden'],
    [409, 'invalid_idempotent_request', 'resend_idempotency_conflict'],
    [429, 'rate_limit_exceeded', 'resend_rate_limit'],
    [500, 'application_error', 'resend_unavailable'],
    [null, 'application_error', 'resend_network'],
  ]) {
    const { sendAdminAlert } = load(async () => ({
      error: { statusCode, name, message: 'private provider response' },
    }));
    const result = await sendAdminAlert('Test', {});
    assert.equal(result.sent, false);
    assert.equal(result.reason, 'delivery_failed');
    assert.equal(result.providerCode, expected);
    assert(!JSON.stringify(result).includes('private'));
  }
});

test('distinguishes timeouts from a provider response without an email ID', async () => {
  const timedOut = load(async () => { throw new Error('Timeout'); }, {}, { timeout: () => AbortSignal.abort() });
  assert.equal((await timedOut.sendAdminAlert('Test', {})).providerCode, 'resend_timeout');
  const noMessageId = load(async () => ({ data: {}, error: null }));
  assert.equal((await noMessageId.sendAdminAlert('Test', {})).providerCode, 'resend_invalid_response');
});

test('receipt goes only to the applicant with bank details below the summary, in HTML and plain text', async () => {
  const messages = [];
  const mailer = load(async (payload, options) => {
    messages.push({ payload, options });
    return { data: { id: 'receipt-id' } };
  }, { ALERT_EMAIL: '' });
  const details = { Referencia: 'VIS-1', Vivienda: '<Piso>', 'Importe de reserva': '666,67 €' };
  const bank = { Beneficiario: 'A & B', IBAN: 'IBAN-TEST', BIC: undefined };
  await mailer.sendCustomerReceipt('ana@example.org', 'VIS-1', details, bank, 'receipt/1');
  const { payload, options } = messages[0];
  assert.deepEqual([...payload.to], ['ana@example.org']);
  assert.equal(payload.replyTo, 'contact@example.org');
  assert.doesNotMatch(payload.html, /Gracias por no responder/);
  assert.equal(options.idempotencyKey, 'receipt/1');
  assert.equal(payload.attachments.length, 1);
  const [attachment] = payload.attachments;
  assert.equal(attachment.filename, 'Casavivienda-VIS-1.pdf');
  assert.equal(attachment.contentType, 'application/pdf');
  const doc = await require('pdf-lib').PDFDocument.load(attachment.content);
  assert.equal(doc.getPageCount(), 1);
  assert.equal(attachment.content, (await pdf.receiptPdf('VIS-1', details, bank)).content);
  for (const body of [payload.html, payload.text]) {
    assert.match(body, /666,67 €[\s\S]*Datos bancarios[\s\S]*IBAN-TEST/);
    assert.doesNotMatch(body, /Administración|expediente|BIC|undefined/);
  }
  assert.match(payload.html, /&lt;Piso&gt;/);
  assert.match(payload.html, /A &amp; B/);
  await mailer.sendCustomerReceipt('ana@example.org', 'VIS-1', details, null, 'receipt/2');
  assert.equal(messages[1].payload.replyTo, 'contact@example.org');
  assert.doesNotMatch(messages[1].payload.html, /Datos bancarios|administración/);
  const invalid = await mailer.sendCustomerReceipt('a@example.org,b@example.org', 'VIS-1', details, bank, 'receipt/3');
  assert.equal(invalid.sent, false);
  assert.equal(messages.length, 2);
});
