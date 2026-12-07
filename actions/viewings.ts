'use server';

import { revalidatePath } from 'next/cache';
import { redirect, RedirectType } from 'next/navigation';

import { createAdminClient } from '@/lib/supabase/admin';
import { upsertClient } from '@/lib/data/clients';
import { recordStatusChange } from '@/lib/data/history';
import {
  viewingRequestSchema,
  type ViewingRequestInput,
} from '@/lib/validations/viewing';
import { generateReference } from '@/lib/utils/reference';
import { sendAdminAlert } from '@/lib/notifications/email';
import { getPropertyEmailDetails } from '@/lib/notifications/property-details';
import { recordRequestSubmission } from '@/lib/data/request-submissions';
import { formatPrice } from '@/lib/utils/format';
import type { ActionResult } from '@/types';
import { getSiteSettings } from '@/lib/data/site-settings';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';

export async function createViewingRequest(
  input: ViewingRequestInput
): Promise<ActionResult> {
  /*
   * Validation du formulaire.
   */
  const parsed =
    viewingRequestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        'Por favor, corrija los campos indicados.',
      fieldErrors:
        parsed.error.flatten().fieldErrors,
    };
  }

  /*
   * Connexion Supabase administrateur.
   */
  const supabase = createAdminClient();

  /*
   * Vérification du logement.
   */
  const {
    data: property,
    error: propertyError,
  } = await supabase
    .from('properties')
    .select('*')
    .eq('id', parsed.data.propertyId)
    .maybeSingle();

  if (propertyError) {
    console.error(
      'PROPERTY ERROR:',
      propertyError
    );

    return {
      success: false,
      message:
        'No se puede comprobar el alojamiento. Inténtelo de nuevo.',
    };
  }

  if (
    !property ||
    !property.is_published
  ) {
    return {
      success: false,
      message:
        'Esta vivienda ya no está disponible.',
    };
  }

  const reservationFee = getMonthlyReservationFee(property);
  if (reservationFee === null) {
    return { success: false, message: 'La reserva requiere un precio de alquiler mensual.' };
  }

  /*
   * Création ou mise à jour du client.
   */
  let client;

  try {
    client = await upsertClient({
      firstName:
        parsed.data.firstName,

      lastName:
        parsed.data.lastName,

      email:
        parsed.data.email,

      phone:
        parsed.data.phone,
    });
  } catch (error) {
    console.error(
      'CLIENT ERROR:',
      error
    );

    return {
      success: false,
      message:
        'No se puede guardar su información. Inténtelo de nuevo.',
    };
  }

  /*
   * Génération de la référence.
   */
  const reference =
    generateReference('VIS');

  const initialStatus = 'payment_pending';

  /*
   * Création de la demande de visite.
   */
  const {
    data: viewing,
    error: insertError,
  } = await supabase
    .from('viewing_requests')
    .insert({
      reference,

      property_id:
        property.id,

      client_id:
        client.id,

      requested_date:
        parsed.data.requestedDate,

      requested_time_slot:
        parsed.data.requestedTimeSlot,

      status:
        initialStatus,

      fee_amount: reservationFee,
      contract_data: {
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        currentAddress: parsed.data.currentAddress,
        desiredMoveInDate: parsed.data.desiredMoveInDate,
        durationMonths: parsed.data.durationMonths,
        occupantsCount: parsed.data.occupantsCount,
      },
    })
    .select('id')
    .single();

  if (
    insertError ||
    !viewing
  ) {
    console.error(
      'VIEWING REQUEST ERROR:',
      insertError?.code
    );

    return {
      success: false,
      message:
        'Se ha producido un error al grabar su solicitud. Inténtelo de nuevo.',
    };
  }

  try {
    await recordRequestSubmission({
      requestType: 'viewing',
      sourceId: viewing.id,
      reference,
      propertyId: property.id,
      clientId: client.id,
      formData: {
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        requestedDate: parsed.data.requestedDate,
        requestedTimeSlot: parsed.data.requestedTimeSlot,
      },
    });
  } catch (error) {
    console.error('VIEWING SUBMISSION ARCHIVE ERROR:', { reference, error });
  }

  /*
   * Historique.
   */
  try {
    await recordStatusChange({
      entityType:
        'viewing_request',

      entityId:
        viewing.id,

      fromStatus:
        null,

      toStatus:
        initialStatus,

      changedBy:
        'client',
    });
  } catch (error) {
    console.error(
      'HISTORY ERROR:',
      error
    );
  }

  await notifyAdmin({
    reference,
    property,
    fee: reservationFee,
    request: parsed.data,
  });

  /*
   * Actualisation des pages administrateur.
   */
  revalidatePath(
    '/admin/visites'
  );

  revalidatePath(
    '/admin'
  );

  redirect(
    `/appartements/${encodeURIComponent(property.slug)}/reserva/confirmation?ref=${encodeURIComponent(reference)}`,
    RedirectType.replace
  );
}

async function notifyAdmin({
  reference,
  property,
  fee,
  request,
}: {
  reference: string;
  property: Parameters<typeof getPropertyEmailDetails>[0];
  fee: number;
  request: ViewingRequestInput;
}) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const delivery = async () => sendAdminAlert(`Nueva solicitud de reserva — ${reference}`, {
      Referencia: reference,
      ...getPropertyEmailDetails(property, await getAmenityLabels(request.propertyId)),
      'Gastos de reserva': formatPrice(fee),
      'Enlace de pago': (await getSiteSettings().catch(() => null))?.payment_link,
      Cliente: `${request.firstName} ${request.lastName}`,
      'Correo electrónico': request.email,
      Teléfono: request.phone,
      Fecha: request.requestedDate,
      Horario: request.requestedTimeSlot,
    });

    const result = await Promise.race([
      delivery(),
      new Promise<{ sent: false; reason: 'timeout' }>((resolve) => {
        timeout = setTimeout(() => resolve({ sent: false, reason: 'timeout' }), 5000);
      }),
    ]);

    if (!result.sent) {
      console.error('RESERVATION NOTIFICATION NOT CONFIRMED:', { reference, reason: result.reason });
    }
  } catch {
    console.error('RESERVATION NOTIFICATION FAILED:', { reference });
  } finally {
    clearTimeout(timeout);
  }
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
