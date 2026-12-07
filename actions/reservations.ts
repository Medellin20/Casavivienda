'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import {
  reservationSchema,
  type ReservationInput,
} from '@/lib/validations/reservation';
import { sendAdminAlert } from '@/lib/notifications/email';
import { getPropertyEmailDetails } from '@/lib/notifications/property-details';
import { getSiteSettings } from '@/lib/data/site-settings';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import { formatPrice } from '@/lib/utils/format';
import type { ActionResult } from '@/types';

/**
 * Transmet le formulaire de réservation à l'agence.
 * Cette action n'enregistre ni client ni réservation : son seul effet est
 * l'envoi de l'e-mail à l'adresse définie dans ALERT_EMAIL.
 */
export async function createReservation(
  input: ReservationInput
): Promise<ActionResult> {
  const parsed = reservationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: 'Por favor, corrija los campos indicados.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = createAdminClient();
  const { data: property, error: propertyError } = await supabase
    .from('properties')
    .select('*')
    .eq('id', parsed.data.propertyId)
    .maybeSingle();

  if (propertyError || !property || !property.is_published) {
    console.error('RESERVATION PAYMENT PROPERTY ERROR:', propertyError);
    return {
      success: false,
      message: 'Esta vivienda ya no está disponible.',
    };
  }

  const fee = getMonthlyReservationFee(property);
  if (fee === null) return { success: false, message: 'No hay gastos de reserva disponibles para esta vivienda.' };

  const [amenityLabels, siteSettings] = await Promise.all([
    getAmenityLabels(property.id),
    getSiteSettings(),
  ]);

  const emailResult = await sendAdminAlert(
    `Nueva solicitud de reserva — ${property.title}`,
    {
      ...getPropertyEmailDetails(
        property,
        amenityLabels
      ),
      'Importe de reserva (dos tercios del alquiler mensual)': formatPrice(fee),
      'Enlace de pago': siteSettings.payment_link,
      Cliente: `${parsed.data.firstName} ${parsed.data.lastName}`,
      'Correo electrónico': parsed.data.email,
      Teléfono: parsed.data.phone,
      'Fecha deseada': parsed.data.desiredMoveInDate,
      Duración: `${parsed.data.durationMonths} meses`,
      Ocupantes: parsed.data.occupantsCount,
      'Animales de compañía': parsed.data.hasPets ? 'Sí' : 'No',
      'Contrato de trabajo': parsed.data.employmentContract,
      'Ingresos mensuales': `${parsed.data.monthlyIncome} €`,
      'Ciudad de origen': parsed.data.originCity,
      Mensaje: parsed.data.message || undefined,
    }
  );

  if (!emailResult.sent) {
    console.error('RESERVATION PAYMENT EMAIL FAILED:', emailResult.reason);
    return {
      success: false,
      message: 'No se puede enviar el correo electrónico. Inténtelo de nuevo.',
    };
  }

  return {
    success: true,
    message: 'Recibirá una notificación por correo electrónico.',
  };
}

async function getAmenityLabels(propertyId: string): Promise<string[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('property_amenities')
    .select('amenities(label_fr)')
    .eq('property_id', propertyId);

  return (data ?? [])
    .map((item) => item.amenities?.label_fr)
    .filter((label): label is string => Boolean(label));
}
