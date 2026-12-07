'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAdminAction } from '@/lib/data/history';
import { siteSettingsSchema, type SiteSettingsInput } from '@/lib/validations/admin';
import type { ActionResult } from '@/types';

export async function updateSiteSettings(input: SiteSettingsInput): Promise<ActionResult> {
  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: 'Corregir la configuración indicada.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { error } = await createAdminClient()
    .from('site_settings')
    .update({
      payment_link: parsed.data.paymentLink.trim(),
      show_payment_link: parsed.data.showPaymentLink,
      viewing_fee: parsed.data.viewingFee,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) {
    console.error('SITE SETTINGS UPDATE ERROR:', error);
    return { success: false, message: 'No se pudo guardar la configuración del sitio.' };
  }

  await logAdminAction({ action: 'site_settings.update' });
  revalidatePath('/', 'layout');
  revalidatePath('/admin/parametres');
  revalidatePath('/contact');
  revalidatePath('/appartements/[slug]/reserver/confirmation', 'page');
  revalidatePath('/appartements/[slug]/reserva/confirmation', 'page');
  revalidatePath('/appartements/[slug]/reserva', 'page');
  return { success: true, message: 'Se han registrado los parámetros del sitio.' };
}
