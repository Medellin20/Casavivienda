import type { RequestSubmission } from '../../types/database';
import { formatPrice } from '../utils/format';
import { getSiteUrl } from '../utils/site-url';
import type { AlertDetails } from './resend';

export function reservationEmail(submission: RequestSubmission) {
  const data = submission.form_data;
  const listing = (data.listing ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => typeof value === 'string' && value.trim() ? value : undefined;
  const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  const money = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? formatPrice(value) : undefined;
  const date = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) ? new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'long', timeZone: 'UTC',
    }).format(new Date(value)) : undefined;
  const duration = number(data.durationMonths);
  const isViewing = submission.request_type === 'viewing';
  const path = isViewing ? '/admin/visites' : '/admin/reservations';
  let dossierUrl: string | undefined;
  try {
    const site = new URL(getSiteUrl());
    if (['http:', 'https:'].includes(site.protocol) && !site.username && !site.password) {
      const url = new URL(path, site);
      url.searchParams.set('request', submission.source_id);
      dossierUrl = url.toString();
    }
  } catch {
    // An invalid site URL must not prevent the alert itself.
  }

  const details: AlertDetails = {
    Referencia: submission.reference,
    Cliente: [text(data.firstName), text(data.lastName)].filter(Boolean).join(' ') || undefined,
    'Correo electrónico': text(data.email),
    Teléfono: text(data.phone),
    Vivienda: text(listing.title),
    Dirección: [text(listing.address), text(listing.postalCode)].filter(Boolean).join(', ') || undefined,
    Ciudad: text(listing.city),
    'Alquiler mensual': money(listing.monthlyRent),
    'Importe de reserva': money(data.reservationFee),
    'Fecha de solicitud': new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid',
    }).format(new Date(submission.created_at)),
    'Fecha de visita solicitada': date(data.requestedDate),
    'Franja horaria': text(data.requestedTimeSlot),
    'Fecha de entrada deseada': date(data.desiredMoveInDate),
    Ocupantes: number(data.occupantsCount),
    'Animales de compañía': typeof data.hasPets === 'boolean' ? (data.hasPets ? 'Sí' : 'No') : undefined,
    'Duración del alquiler': duration === undefined ? undefined : `${duration} meses`,
    Profesión: text(data.profession),
    'Contrato de trabajo': text(data.employmentContract),
    'Ingresos mensuales declarados': money(data.monthlyIncome),
    'Ciudad de origen': text(data.originCity),
    Mensaje: text(data.message),
  };

  return {
    subject: `${isViewing ? 'Nueva solicitud de reserva' : 'Nueva solicitud de alquiler'} — ${submission.reference}`,
    details,
    dossierUrl,
  };
}
