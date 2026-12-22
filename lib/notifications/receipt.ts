import type { BankSettings } from '../../types/database';
import { CONTACT_EMAIL } from '../utils/constants';
import { isDemoBankSettings } from '../utils/bank';
import { spanishLabel } from '../utils/spanish-display';
import type { AlertDetails } from './resend';

export function customerReceipt(details: AlertDetails, settings: BankSettings | null) {
  // Only customer-facing fields belong here. Never forward the complete admin alert.
  const receipt: AlertDetails = {};
  for (const label of [
    'Referencia', 'Fecha de solicitud', 'Cliente', 'Correo electrónico', 'Vivienda', 'Dirección', 'Ciudad',
    'Fecha de visita solicitada', 'Franja horaria', 'Fecha de entrada deseada', 'Duración del alquiler',
    'Importe de reserva',
  ]) {
    receipt[label] = details[label];
  }
  receipt['Estado al presentar la solicitud'] = 'Pendiente de pago';
  const bank = settings?.show_on_confirmations && !isDemoBankSettings(settings)
    && settings.beneficiary_name?.trim() && settings.bank_name?.trim() ? {
      Beneficiario: settings.beneficiary_name,
      IBAN: settings.iban,
      BIC: settings.bic || undefined,
      Banco: settings.bank_name,
      'Referencia que debe indicarse': details.Referencia,
      Instrucciones: settings.payment_instructions ? spanishLabel(settings.payment_instructions) : undefined,
      'Después del pago': `Envíe una captura del justificante a ${CONTACT_EMAIL} e indique la referencia de su solicitud.`,
    } : null;
  return { receipt, bank };
}
