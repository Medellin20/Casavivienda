import { spanishLabel } from '../utils/spanish-display';

import nodemailer from 'nodemailer';

export type AlertDetails = Record<
  string,
  string | number | null | undefined
>;

export type MailFailure = 'not_configured' | 'invalid_recipient' | 'smtp_auth' |
  'smtp_connection' | 'smtp_timeout' | 'smtp_rejected' | 'delivery_failed';

export type EmailAlertResult =
  | { sent: true; warning?: 'partial_rejection' }
  | { sent: false; reason: MailFailure };

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  const recipients = [...new Set((process.env.ALERT_EMAIL ?? '').split(/[;,]/)
    .map((address) => address.trim().toLowerCase()).filter(Boolean))];
  return { user, appPassword, recipients };
}

export function getGmailDiagnostics() {
  const { user, appPassword, recipients } = getGmailConfig();
  return {
    userConfigured: Boolean(user),
    passwordConfigured: Boolean(appPassword),
    recipientsConfigured: recipients.length > 0,
    recipientsValid: recipients.length > 0 && recipients.every(isValidEmail),
  };
}

function getMailFailure(error: unknown): MailFailure {
  const { code, responseCode } = (error ?? {}) as { code?: string; responseCode?: number };
  if (code === 'EAUTH' || responseCode === 534 || responseCode === 535) return 'smtp_auth';
  if (code === 'ETIMEDOUT' || code === 'ESOCKETTIMEDOUT') return 'smtp_timeout';
  if (['ECONNECTION', 'ECONNREFUSED', 'ECONNRESET', 'EDNS', 'ESOCKET', 'ETLS'].includes(code ?? '')) return 'smtp_connection';
  if (code === 'EENVELOPE' || (responseCode ?? 0) >= 400) return 'smtp_rejected';
  return 'delivery_failed';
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
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
}

/**
 * Envoie une alerte e-mail à l'administrateur.
 *
 * Variables d'environnement nécessaires :
 *
 * GMAIL_USER
 * GMAIL_APP_PASSWORD
 * ALERT_EMAIL
 */
export async function sendAdminAlert(
  subject: string,
  details: AlertDetails,
  options: { messageId?: string; dossierUrl?: string } = {},
): Promise<EmailAlertResult> {
  const { user, appPassword, recipients } = getGmailConfig();
  if (!user || !appPassword || recipients.length === 0) return { sent: false, reason: 'not_configured' };
  if (!recipients.every(isValidEmail)) return { sent: false, reason: 'invalid_recipient' };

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

  const receivedAt = new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Europe/Madrid',
  }).format(new Date());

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

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,

      auth: {
        user,
        pass: appPassword,
      },

      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 5000,
      dnsTimeout: 5000,
      tls: { minVersion: 'TLSv1.2' },
    });

    const info = await transporter.sendMail({
      from: {
        name: 'Casavivienda',
        address: user,
      },

      to: recipients,

      subject,
      messageId: options.messageId,

      text,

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
              Nueva solicitud recibida en Casavivienda.
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="padding:32px 12px;background:#F6F7FB;">
              <tr><td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:680px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(5,19,50,.10);">
                  <tr><td style="padding:24px 28px;background:#051332;">
                    <p style="margin:0 0 6px;color:#F7D77F;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">Casavivienda · Administración</p>
                    <h1 style="margin:0;color:#ffffff;font-size:23px;line-height:1.3;">${escapeHtml(subject)}</h1>
                  </td></tr>
                  <tr><td style="padding:28px;">
                    <p style="margin:0 0 5px;color:#0B1D42;font-size:16px;font-weight:700;">Se ha recibido una nueva solicitud.</p>
                    <p style="margin:0 0 22px;color:#64748b;font-size:13px;line-height:1.5;">Recibido el ${escapeHtml(receivedAt)} · Información enviada desde el sitio.</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e8edf1;border-radius:10px;border-spacing:0;overflow:hidden;">
                      ${rows}
                    </table>
                    <div style="margin-top:24px;padding:14px 16px;border-left:4px solid #B57A0F;background:#FFF8E6;color:#453014;font-size:13px;line-height:1.55;">
                      ${options.dossierUrl
                        ? `<a href="${escapeHtml(options.dossierUrl)}" style="font-weight:700;color:#453014">Abrir expediente en la administración</a>`
                        : 'Abra la administración para seguir esta solicitud.'}
                    </div>
                  </td></tr>
                  <tr><td style="padding:18px 28px;border-top:1px solid #e8edf1;background:#f8fafc;color:#80909b;font-size:12px;line-height:1.5;">
                    Este correo electrónico es enviado automáticamente por Casavivienda. Gracias por no responder.
                  </td></tr>
                </table>
              </td></tr>
            </table>
          </body>
        </html>
      `,
    });

    if (info.accepted.length === 0) return { sent: false, reason: 'smtp_rejected' };
    return info.rejected.length > 0
      ? { sent: true, warning: 'partial_rejection' }
      : { sent: true };
  } catch (error) {
    return { sent: false, reason: getMailFailure(error) };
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
