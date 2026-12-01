begin;

-- Les réglages de paiement restent lisibles. Le téléphone d’agence est privé.
revoke select on table public.site_settings from public, anon, authenticated;
revoke select (footer_phone) on table public.site_settings from public, anon, authenticated;
grant select (id, payment_link, show_payment_link, viewing_fee, updated_at)
  on table public.site_settings to anon, authenticated;

commit;
