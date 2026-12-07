'use server';

import { revalidatePath } from 'next/cache';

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

export async function createViewingRequest(
  input: ViewingRequestInput
): Promise<ActionResult<{ reference: string }>> {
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

  const siteSettings = await getSiteSettings();
  const viewingFee = siteSettings.viewing_fee;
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

      fee_amount: viewingFee,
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

  /*
   * Envoi de l'e-mail administrateur.
   */
  const emailResult =
    await sendAdminAlert(
      `Nueva solicitud de reserva — ${reference}`,
      {
        Referencia:
          reference,

        ...getPropertyEmailDetails(
          property,
          await getAmenityLabels(property.id)
        ),
        'Gastos de reserva': formatPrice(viewingFee),
        'Enlace de pago': siteSettings.payment_link,

        Cliente:
          `${parsed.data.firstName} ${parsed.data.lastName}`,

        'Correo electrónico':
          parsed.data.email,

        Teléfono:
          parsed.data.phone,

        Fecha:
          parsed.data.requestedDate,

        Horario:
          parsed.data.requestedTimeSlot,
      }
    );

  /*
   * L'e-mail est uniquement une notification.
   * La demande a déjà été enregistrée.
   */
  if (!emailResult.sent) {
    console.error(
      'ADMIN EMAIL FAILED:',
      {
        reference,
        reason:
          emailResult.reason,
      }
    );
  } else {
    console.log(
      `ADMIN EMAIL SENT FOR ${reference}`
    );
  }

  /*
   * Actualisation des pages administrateur.
   */
  revalidatePath(
    '/admin/visites'
  );

  revalidatePath(
    '/admin'
  );

  /*
   * Réponse au formulaire.
   */
  return {
    success: true,

    message:
      'Su solicitud de reserva ha sido recibida.',

    data: {
      reference,
    },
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
