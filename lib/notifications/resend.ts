import { CONTACT_EMAIL } from '../utils/constants';
import { receiptPdf } from './receipt-pdf';
import { spanishLabel } from '../utils/spanish-display';

import { Resend } from 'resend';

export type AlertDetails = Record<
  string,
  string | number | null | undefined
>;

type ProviderFailure = 'resend_auth' | 'resend_forbidden' | 'resend_rate_limit' |
  'resend_timeout' | 'resend_network' | 'resend_unavailable' | 'resend_rejected' |
  'resend_idempotency_conflict' | 'resend_invalid_response';

export type EmailAlertResult =
  | { sent: true; providerId: string }
  | { sent: false; reason: 'not_configured' | 'invalid_recipient' | 'delivery_failed'; providerCode?: ProviderFailure };

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const recipients = [...new Set((process.env.ALERT_EMAIL ?? '').split(/[;,]/)
    .map((address) => address.trim().toLowerCase()).filter(Boolean))];
  const senderAddress = from?.match(/^[^<>\r\n]+ <([^<>]+)>$/)?.[1] ?? from;
  return { apiKey, from, senderAddress, recipients };
}

export function getResendDiagnostics() {
  const { apiKey, from, senderAddress, recipients } = getResendConfig();
  return {
    apiKeyConfigured: Boolean(apiKey),
    senderConfigured: Boolean(from),
    senderValid: Boolean(senderAddress && isValidEmail(senderAddress)),
    recipientsConfigured: recipients.length > 0,
    recipientsValid: recipients.length > 0 && recipients.every(isValidEmail),
  };
}

function getProviderFailure(status: number | null, name: string): ProviderFailure {
  if (status === 401) return 'resend_auth';
  if (status === 403) return 'resend_forbidden';
  if (status === 429) return 'resend_rate_limit';
  if (status === 409 && name === 'invalid_idempotent_request') return 'resend_idempotency_conflict';
  if (status === null) return 'resend_network';
  if (status >= 500) return 'resend_unavailable';
  return 'resend_rejected';
}

/**
 * Échappe les caractères HTML dangereux.
 */
function escapeHtml(value: string): string {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;',
      })[character] ?? character
  );
}

/**
 * Vérifie si une adresse e-mail est valide.
 */
function isValidEmail(address: string): boolean {
  return /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(address);
}

export async function sendAdminAlert(
  subject: string,
  details: AlertDetails,
  options: { idempotencyKey?: string; dossierUrl?: string } = {},
): Promise<EmailAlertResult> {
  return sendMessage(getResendConfig().recipients, subject, details, options);
}

export function sendCustomerReceipt(
  recipient: string, reference: string, details: AlertDetails, bank: AlertDetails | null, idempotencyKey: string,
) {
  return sendMessage([recipient], `Justificante de solicitud de reserva — ${reference}`, details, { reference, bank, idempotencyKey });
}

async function sendMessage(
  recipients: string[], subject: string, details: AlertDetails,
  options: { idempotencyKey?: string; dossierUrl?: string; reference?: string; bank?: AlertDetails | null },
): Promise<EmailAlertResult> {
  const { apiKey, from, senderAddress } = getResendConfig();
  if (!apiKey || !from || !senderAddress || !isValidEmail(senderAddress) || recipients.length === 0) {
    return { sent: false, reason: 'not_configured' };
  }
  if (!recipients.every(isValidEmail)) return { sent: false, reason: 'invalid_recipient' };

  const customer = options.bank !== undefined;
  const bankTitle = 'Datos bancarios para su transferencia';
  const bankText = options.bank ? [bankTitle, ...Object.entries(options.bank)
    .filter(([, value]) => value != null)
    .map(([label, value]) => `${label}: ${value}`)].join('\n') : '';
  const receiptMessage = 'Hemos registrado su solicitud. Adjuntamos el justificante en PDF. Este documento no acredita el pago.';
  const text = Object.entries(details)
    .filter(
      ([, value]) =>
        value !== undefined &&
        value !== null
    )
    .map(
      ([label, value]) =>
        `${label}: ${emailValue(label, value)}`
    )
    .join('\n') + (options.dossierUrl ? `\nAbrir expediente: ${options.dossierUrl}` : '');

  const receivedAt = details['Fecha de solicitud'] ?? details.Fecha;
  const requestMessage = customer ? receiptMessage : options.idempotencyKey
    ? 'Se ha recibido una nueva solicitud.'
    : 'Este es un correo de prueba.';

  const rows = Object.entries(details)
    .filter(
      ([, value]) =>
        value !== undefined &&
        value !== null
    )
    .map(([label, value], index) => `
        <tr>
          <td
            style="
              width: 42%;
              padding: 13px 16px;
              color: #64748b;
              background: ${index % 2 === 0 ? '#f8fafc' : '#ffffff'};
              border-bottom: 1px solid #e8edf1;
              vertical-align: top;
              font-size: 13px;
              font-weight: 600;
            "
          >
            ${escapeHtml(label)}
          </td>

          <td
            style="
              padding: 13px 16px;
              font-weight: 600;
              color: #0B1D42;
              background: ${index % 2 === 0 ? '#f8fafc' : '#ffffff'};
              border-bottom: 1px solid #e8edf1;
              vertical-align: top;
              font-size: 14px;
              line-height: 1.45;
              word-break: break-word;
            "
          >
            ${escapeHtml(emailValue(label, value))}
          </td>
        </tr>
      `
    )
    .join('');

  const attachments = options.reference
    ? [await receiptPdf(options.reference, details, options.bank ?? null)]
    : undefined;
  const signal = AbortSignal.timeout(8000);
  try {
    const resend = new Resend(apiKey, { baseUrl: 'https://api.resend.com' });
    const { data, error } = await resend.emails.send({
      from: from === senderAddress ? `Casavivienda <${from}>` : from,
      to: recipients,
      replyTo: customer ? CONTACT_EMAIL : undefined,
      attachments,
      subject,
      text: customer ? [subject, receiptMessage, text, bankText].filter(Boolean).join('\n\n') : text,
      html: `
        <!DOCTYPE html>

        <html lang="es">
          <head>
            <meta charset="UTF-8" />

            <meta
              name="viewport"
              content="width=device-width, initial-scale=1.0"
            />

            <title>
              ${escapeHtml(subject)}
            </title>
          </head>

          <body style="margin:0;padding:0;background:#F6F7FB;font-family:Arial,Helvetica,sans-serif;color:#0B1D42;">
            <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
              ${requestMessage}
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="padding:32px 12px;background:#F6F7FB;">
              <tr><td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:680px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(5,19,50,.10);">
                  <tr><td style="padding:24px 28px;background:#051332;">
                    <p style="margin:0 0 6px;color:#F7D77F;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">Casavivienda${customer ? '' : ' · Administración'}</p>
                    <h1 style="margin:0;color:#ffffff;font-size:23px;line-height:1.3;">${escapeHtml(subject)}</h1>
                  </td></tr>
                  <tr><td style="padding:28px;">
                    <p style="margin:0 0 5px;color:#0B1D42;font-size:16px;font-weight:700;">${requestMessage}</p>
                    <p style="margin:0 0 22px;color:#64748b;font-size:13px;line-height:1.5;">${receivedAt == null ? 'Casavivienda' : escapeHtml(String(receivedAt))} · Información enviada desde el sitio.</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e8edf1;border-radius:10px;border-spacing:0;overflow:hidden;">
                      ${rows}
                    </table>
                    ${customer ? (bankText ? `
                      <div style="margin-top:24px;padding:18px;background:#f1f7f6;border-radius:10px;line-height:1.65;overflow-wrap:anywhere;">
                        <h2 style="margin:0 0 10px;font-size:18px;">${bankTitle}</h2>
                        ${Object.entries(options.bank ?? {}).filter(([, value]) => value != null)
                          .map(([label, value]) => `<div><strong>${escapeHtml(label)}</strong> · ${escapeHtml(String(value))}</div>`).join('')}
                      </div>` : '') : `
                    <div style="margin-top:24px;padding:14px 16px;border-left:4px solid #B57A0F;background:#FFF8E6;color:#453014;font-size:13px;line-height:1.55;">
                      ${options.dossierUrl
                        ? `<a href="${escapeHtml(options.dossierUrl)}" style="font-weight:700;color:#453014">Abrir expediente en la administración</a>`
                        : 'Abra la administración de Casavivienda.'}
                    </div>`}
                  </td></tr>
                  <tr><td style="padding:18px 28px;border-top:1px solid #e8edf1;background:#f8fafc;color:#80909b;font-size:12px;line-height:1.5;">
                    ${customer ? 'Si tiene alguna pregunta, puede responder a este correo.' : 'Este correo electrónico es enviado automáticamente por Casavivienda. Gracias por no responder.'}
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
        </html>
      `,
    }, { signal, idempotencyKey: options.idempotencyKey });

    if (signal.aborted) return { sent: false, reason: 'delivery_failed', providerCode: 'resend_timeout' };
    if (error) return { sent: false, reason: 'delivery_failed', providerCode: getProviderFailure(error.statusCode, error.name) };
    if (!data?.id) return { sent: false, reason: 'delivery_failed', providerCode: 'resend_invalid_response' };
    return { sent: true, providerId: data.id };
  } catch {
    return { sent: false, reason: 'delivery_failed', providerCode: signal.aborted ? 'resend_timeout' : 'resend_network' };
  }
}

function emailValue(label: string, value: unknown): string {
  const text = String(value);
  if (['Contrato de trabajo', 'Contrato', 'Interior', 'Estado de mantenimiento', 'Construcción', 'Tipo'].includes(label)) {
    return spanishLabel(text);
  }
  if (label === 'Equipamiento') return text.split(', ').map(spanishLabel).join(', ');
  return text;
}
