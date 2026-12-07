'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect, RedirectType } from 'next/navigation';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { upsertClient } from '@/lib/data/clients';
import { processAfterSubmission } from '@/lib/notifications/queue';
import { saveRequestSubmission } from '@/lib/data/request-submissions';
import { viewingRequestSchema, type ViewingRequestInput } from '@/lib/validations/viewing';
import { generateReference } from '@/lib/utils/reference';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import type { ActionResult } from '@/types';

export async function createViewingRequest(
  input: ViewingRequestInput,
  submissionKey: string = randomUUID(),
): Promise<ActionResult> {
  const parsed = viewingRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: 'Por favor, corrija los campos indicados.', fieldErrors: parsed.error.flatten().fieldErrors };
  }
  if (!z.string().uuid().safeParse(submissionKey).success) {
    return { success: false, message: 'Vuelva a abrir el formulario e inténtelo de nuevo.' };
  }

  const { propertyId, requestedDate, requestedTimeSlot, ...contract } = parsed.data;
  let destination: string;
  try {
    const supabase = createAdminClient();
    const { data: property, error } = await supabase.from('properties').select('*').eq('id', propertyId).maybeSingle();
    if (error) throw new Error(error.code);
    if (!property?.is_published) return { success: false, message: 'Esta vivienda ya no está disponible.' };

    const fee = getMonthlyReservationFee(property);
    if (fee === null) return { success: false, message: 'La reserva requiere un precio de alquiler mensual.' };

    const client = await upsertClient(contract);
    const reference = await saveRequestSubmission('viewing_requests', {
      submission_key: submissionKey,
      reference: generateReference('VIS'),
      property_id: property.id,
      client_id: client.id,
      requested_date: requestedDate,
      requested_time_slot: requestedTimeSlot,
      status: 'payment_pending',
      fee_amount: fee,
      contract_data: contract,
    });
    destination = `/appartements/${encodeURIComponent(property.slug)}/reserva/confirmation?ref=${encodeURIComponent(reference)}`;
  } catch {
    console.error('VIEWING SUBMISSION FAILED');
    return { success: false, message: 'No se pudo guardar su solicitud. Inténtelo de nuevo.' };
  }

  await processAfterSubmission();
  revalidatePath('/admin/visites');
  revalidatePath('/admin');
  redirect(destination, RedirectType.replace);
}
