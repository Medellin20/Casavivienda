alter table public.viewing_requests
  add column if not exists contract_data jsonb;
