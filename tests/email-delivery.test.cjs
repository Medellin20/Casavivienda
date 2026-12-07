const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(sendMail) {
  const context = {
    exports: {},
    console: { log() {}, error() {} },
    process: { env: {
      GMAIL_USER: 'sender@example.com', GMAIL_APP_PASSWORD: 'test-password', ALERT_EMAIL: 'admin@example.com',
    } },
    require: (name) => name === '../utils/spanish-display' ? loadSpanishDisplay() : name === 'server-only' ? {} : {
      createTransport: () => ({
        verify: () => { throw new Error('Redundant SMTP verification'); },
        sendMail,
      }),
    },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/notifications/gmail.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true },
  }).outputText, context);
  return context.exports.sendAdminAlert;
}

test('sends directly without a preliminary SMTP connection', async () => {
  let calls = 0;
  const send = load(async (message) => {
    calls++;
    assert.equal(message.to[0], 'admin@example.com');
    assert.equal(message.subject, 'Test');
    assert(message.text.includes('Client: Example'));
    return { messageId: 'test-id', accepted: ['admin@example.com'], rejected: [] };
  });
  assert.equal((await send('Test', { Client: 'Example' })).sent, true);
  assert.equal(calls, 1);
});

test('waits for SMTP acceptance before reporting success', async () => {
  let accept;
  const send = load(() => new Promise((resolve) => { accept = resolve; }));
  let finished = false;
  const result = send('Test', {}).then((value) => { finished = true; return value; });
  await Promise.resolve();
  assert.equal(finished, false);
  accept({ messageId: 'test-id', accepted: ['admin@example.com'], rejected: [] });
  assert.equal((await result).sent, true);
});

test('preserves delivery failure reporting', async () => {
  const send = load(async () => { throw new Error('SMTP unavailable'); });
  const result = await send('Test', {});
  assert.equal(result.sent, false);
  assert.equal(result.reason, 'delivery_failed');
});

function loadSpanishDisplay() {
  const context = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/utils/spanish-display.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
  }).outputText, context);
  return context.exports;
}

test('localizes email labels and known values while preserving submitted content', async () => {
  const details = {
    'Animales de compañía': 'Sí',
    'Contrato de trabajo': 'CDI',
    'Interior': 'Ongemeubileerd',
    Message: 'Oui, je souhaite visiter. <script>test</script>',
    Client: 'François Dupont',
    Email: 'francois@example.com',
  };
  const before = JSON.stringify(details);
  let delivered;
  const send = load(async (message) => { delivered = message; return { messageId: 'test-id', accepted: ['admin@example.com'], rejected: [] }; });
  assert.equal((await send('Nueva solicitud de visita — VIS-123', details)).sent, true);
  assert.equal(delivered.subject, 'Nueva solicitud de visita — VIS-123');
  assert.match(delivered.text, /Animales de compañía: Sí/);
  assert.match(delivered.text, /Contrato de trabajo: Contrato indefinido/);
  assert.match(delivered.text, /Interior: Sin amueblar/);
  assert(delivered.text.includes(details.Message));
  assert(delivered.text.includes(details.Client));
  assert(delivered.html.includes('lang="es"'));
  assert.equal(delivered.from.name, 'Casavivienda');
  assert(!delivered.html.includes('<script>'));
  assert.equal(JSON.stringify(details), before);
});


test('sanitizes SMTP authentication, connection and timeout errors', async () => {
  for (const [error, reason] of [
    [{ code: 'EAUTH', responseCode: 535 }, 'smtp_auth'],
    [{ code: 'ECONNREFUSED' }, 'smtp_connection'],
    [{ code: 'ETIMEDOUT' }, 'smtp_timeout'],
    [{ code: 'EENVELOPE', responseCode: 550 }, 'smtp_rejected'],
  ]) {
    const send = load(async () => { throw { ...error, message: 'private SMTP response' }; });
    const result = await send('Test', {});
    assert.equal(result.sent, false);
    assert.equal(result.reason, reason);
    assert(!JSON.stringify(result).includes('private SMTP response'));
  }
});

test('uses a stable event message ID and exposes partial SMTP rejection', async () => {
  const send = load(async (mail) => {
    assert.equal(mail.messageId, '<reservation-job@casavivienda.invalid>');
    assert.match(mail.text, /Abrir expediente:/);
    assert.match(mail.html, /href="https:\/\/example.invalid\/admin\/reservations\?request=job"/);
    return { accepted: ['admin@example.com'], rejected: ['other@example.com'] };
  });
  const result = await send('Test', {}, {
    messageId: '<reservation-job@casavivienda.invalid>',
    dossierUrl: 'https://example.invalid/admin/reservations?request=job',
  });
  assert.equal(result.sent, true);
  assert.equal(result.warning, 'partial_rejection');
});
