'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { upsertClient } from '@/lib/data/clients';
import { processAfterSubmission } from '@/lib/notifications/queue';
import { saveRequestSubmission } from '@/lib/data/request-submissions';
import { reservationSchema, type ReservationInput } from '@/lib/validations/reservation';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import { generateReference } from '@/lib/utils/reference';
import type { ActionResult } from '@/types';

export async function createReservation(
  input: ReservationInput,
  submissionKey: string = randomUUID(),
): Promise<ActionResult<{ reference: string }>> {
  const parsed = reservationSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: 'Por favor, corrija los campos indicados.', fieldErrors: parsed.error.flatten().fieldErrors };
  }
  if (!z.string().uuid().safeParse(submissionKey).success) {
    return { success: false, message: 'Vuelva a abrir el formulario e inténtelo de nuevo.' };
  }

  const data = parsed.data;
  try {
    const supabase = createAdminClient();
    const { data: property, error } = await supabase.from('properties').select('*').eq('id', data.propertyId).maybeSingle();
    if (error) throw new Error(error.code);
    if (!property?.is_published) return { success: false, message: 'Esta vivienda ya no está disponible.' };

    const fee = getMonthlyReservationFee(property);
    if (fee === null) return { success: false, message: 'No hay gastos de reserva disponibles para esta vivienda.' };

    const client = await upsertClient(data);
    const reference = await saveRequestSubmission('reservations', {
      submission_key: submissionKey,
      reference: generateReference('REN'),
      property_id: property.id,
      client_id: client.id,
      contact_data: { firstName: data.firstName, lastName: data.lastName, email: data.email, phone: data.phone },
      desired_move_in_date: data.desiredMoveInDate,
      duration_months: data.durationMonths,
      occupants_count: data.occupantsCount,
      has_pets: data.hasPets,
      monthly_income: data.monthlyIncome,
      employment_contract: data.employmentContract,
      origin_city: data.originCity,
      message: data.message || null,
      fee_amount: fee,
      status: 'submitted',
    });

    await processAfterSubmission();
    revalidatePath('/admin/reservations');
    revalidatePath('/admin');
    return { success: true, message: 'Su solicitud se ha registrado.', data: { reference } };
  } catch {
    console.error('RESERVATION SUBMISSION FAILED');
    return { success: false, message: 'No se pudo guardar su solicitud. Inténtelo de nuevo.' };
  }
}
