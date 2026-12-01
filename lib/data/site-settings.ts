import { createClient } from '@/lib/supabase/server';
import type { SiteSettings } from '@/types/database';

const DEFAULT_VIEWING_FEE = 50;

type PublicSiteSettings = Omit<SiteSettings, 'footer_phone'>;

export async function getSiteSettings(): Promise<PublicSiteSettings> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('id, payment_link, show_payment_link, viewing_fee, updated_at')
    .eq('id', 1)
    .returns<PublicSiteSettings[]>()
    .maybeSingle();

  if (error) {
    throw new Error(`No se puede cargar la configuración del sitio: ${error.message}`);
  }

  const paymentLink = data?.payment_link?.trim() ?? '';

  return {
    id: 1,
    payment_link: paymentLink,
    show_payment_link: Boolean(paymentLink && data?.show_payment_link),
    viewing_fee: data?.viewing_fee ?? DEFAULT_VIEWING_FEE,
    updated_at: data?.updated_at || new Date(0).toISOString(),
  };
}
