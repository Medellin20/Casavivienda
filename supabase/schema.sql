-- =============================================================================
-- Casavivienda — SCHÉMA DE BASE DE DONNÉES
-- À exécuter dans Supabase SQL Editor (Project > SQL Editor > New query)
-- Ordre d'exécution : schema.sql -> rls_policies.sql -> seed.sql
-- Puis exécuter migrations/202612070002_reservation_notifications.sql.
-- Puis migrations/202612220001_customer_receipts.sql après déploiement du worker.
-- =============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

create type property_status as enum ('draft', 'available', 'reserved', 'rented', 'unavailable');
create type property_type as enum ('appartement', 'studio', 'maison', 'chambre', 'loft', 'duplex', 'villa', 'terrain');

create type viewing_status as enum (
  'pending', 'payment_pending', 'paid', 'confirmed', 'cancelled', 'completed'
);

create type reservation_status as enum (
  'submitted', 'under_review', 'accepted', 'rejected', 'awaiting_guarantee',
  'guarantee_paid', 'confirmed', 'cancelled'
);

create type guarantee_status as enum (
  'awaiting_payment', 'payment_declared', 'payment_received',
  'reservation_confirmed', 'refund_requested', 'refund_processing',
  'refunded', 'cancelled'
);

create type refund_status as enum (
  'requested', 'approved', 'processing', 'refunded', 'rejected'
);

create type contact_status as enum ('new', 'in_progress', 'closed');

create table site_settings (
  id integer primary key default 1 check (id = 1),
  footer_phone text not null default '',
  payment_link text not null default '',
  show_payment_link boolean not null default false,
  viewing_fee numeric(10, 2) not null default 50,
  updated_at timestamptz not null default now()
);

insert into site_settings (id, payment_link, show_payment_link, viewing_fee)
values (1, '', false, 50)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- CLIENTS
-- Prospects / locataires. Pas d'auth Supabase obligatoire : on identifie
-- un client par email. Si Supabase Auth est activé plus tard, on peut lier
-- auth_user_id.
-- -----------------------------------------------------------------------------

create table clients (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text,
  profession text,
  monthly_income numeric(10, 2),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index clients_email_idx on clients (lower(email));

-- -----------------------------------------------------------------------------
-- PROPERTIES
-- -----------------------------------------------------------------------------

create table properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text,
  description text,
  property_type property_type,

  price_period text check (price_period in ('mois', 'semaine', 'nuit', 'total')),
  transaction_type text check (transaction_type in ('Location', 'Vente')),
  availability text check (availability in ('Sans restriction', 'Immédiate', 'À partir d''une date')),
  sub_district text,

  -- Localisation
  address text, -- adresse affichée sur la fiche si renseignée
  city text,
  postal_code text,
  district text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),

  -- Prix
  price numeric(10, 2),
  service_charges numeric(10, 2),
  deposit_amount numeric(10, 2),
  viewing_fee numeric(10, 2),

  -- Caractéristiques
  surface numeric,
  bedrooms integer,
  bathrooms integer,
  rooms integer,
  floor integer,
  floors_count integer,
  volume_m3 numeric(8, 2),
  contract_type text,
  interior_type text,
  condition text,
  construction_type text,
  construction_year integer,
  energy_class text,
  availability_details text,
  rental_type text,
  orientation text,
  hot_water text,
  heating text,
  building_age text,
  energy_consumption numeric check (energy_consumption >= 0),
  emissions_label text check (emissions_label in ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
  emissions numeric check (emissions >= 0),
  elevator boolean,
  has_balcony boolean,
  has_terrace boolean,
  has_parking boolean,
  has_garage boolean,
  has_garden boolean,
  furnished boolean,

  -- Disponibilité
  available_from date,
  minimum_stay_months integer,

  -- Statut / visibilité
  status property_status not null default 'draft',
  is_published boolean not null default false,
  is_featured boolean not null default false,

  view_count integer not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_city_idx on properties (city);
create index properties_status_idx on properties (status);
create index properties_published_idx on properties (is_published) where is_published = true;
create index properties_price_idx on properties (price);
create index properties_created_idx on properties (created_at desc);

-- -----------------------------------------------------------------------------
-- PROPERTY IMAGES
-- -----------------------------------------------------------------------------

create table property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  storage_path text not null,        -- chemin dans le bucket property-images
  url text not null,                 -- URL publique complète (cache)
  alt_text text,
  is_main boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index property_images_property_idx on property_photos (property_id, position);
create unique index property_images_one_primary_idx on property_photos (property_id) where is_main = true;

-- -----------------------------------------------------------------------------
-- AMENITIES (catalogue) + PROPERTY_AMENITIES (liaison)
-- -----------------------------------------------------------------------------

create table amenities (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,          -- ex: 'wifi', 'heating', 'dishwasher'
  label_fr text not null,
  icon text                          -- nom d'icône lucide-react
);

create table property_amenities (
  property_id uuid not null references properties(id) on delete cascade,
  amenity_id uuid not null references amenities(id) on delete cascade,
  primary key (property_id, amenity_id)
);

-- -----------------------------------------------------------------------------
-- VIEWING REQUESTS (demandes de visite)
-- -----------------------------------------------------------------------------

create table viewing_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,     -- ex: VIS-2026-000123
  property_id uuid not null references properties(id) on delete restrict,
  client_id uuid not null references clients(id) on delete restrict,

  requested_date date not null,
  requested_time_slot text not null,  -- ex: '14:00 - 14:30'
  contract_data jsonb,

  status viewing_status not null default 'pending',
  fee_amount numeric(10, 2) not null default 0,

  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  paid_at timestamptz,

  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index viewing_requests_property_idx on viewing_requests (property_id);
create index viewing_requests_client_idx on viewing_requests (client_id);
create index viewing_requests_status_idx on viewing_requests (status);
create index viewing_requests_date_idx on viewing_requests (requested_date);

-- -----------------------------------------------------------------------------
-- RESERVATIONS (demande de location d'un logement)
-- -----------------------------------------------------------------------------

create table reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,     -- ex: REN-2026-000123
  property_id uuid not null references properties(id) on delete restrict,
  client_id uuid not null references clients(id) on delete restrict,

  desired_move_in_date date not null,
  duration_months integer not null default 12,
  occupants_count integer not null default 1,
  has_pets boolean not null default false,
  profession text,
  monthly_income numeric(10, 2),
  employment_contract text,
  origin_city text,
  message text,

  status reservation_status not null default 'submitted',

  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reservations_property_idx on reservations (property_id);
create index reservations_client_idx on reservations (client_id);
create index reservations_status_idx on reservations (status);

-- -----------------------------------------------------------------------------
-- REQUEST SUBMISSIONS (registre unifié des formulaires de visite et paiement)
-- -----------------------------------------------------------------------------

create table request_submissions (
  id uuid primary key default gen_random_uuid(),
  request_type text not null check (request_type in ('viewing', 'reservation_payment')),
  source_id uuid not null,
  reference text not null unique,
  property_id uuid not null references properties(id) on delete restrict,
  client_id uuid not null references clients(id) on delete restrict,
  form_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index request_submissions_type_created_idx on request_submissions (request_type, created_at desc);
create index request_submissions_property_idx on request_submissions (property_id);
create index request_submissions_client_idx on request_submissions (client_id);

-- -----------------------------------------------------------------------------
-- GUARANTEE PAYMENTS (dépôt de garantie par virement)
-- -----------------------------------------------------------------------------

create table guarantee_payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,     -- ex: GUARANTEE-REN-000123
  reservation_id uuid not null references reservations(id) on delete restrict,
  client_id uuid not null references clients(id) on delete restrict,

  amount numeric(10, 2) not null,
  status guarantee_status not null default 'awaiting_payment',

  -- Déclaration du virement par le client
  declared_transfer_date date,
  declared_bank_name text,
  declared_reference text,
  proof_storage_path text,            -- justificatif dans Supabase Storage

  validated_at timestamptz,
  validated_by text,                  -- identifiant/nom de l'admin

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guarantee_payments_reservation_idx on guarantee_payments (reservation_id);
create index guarantee_payments_status_idx on guarantee_payments (status);

-- -----------------------------------------------------------------------------
-- REFUND REQUESTS (demandes de remboursement de garantie)
-- -----------------------------------------------------------------------------

create table refund_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,      -- ex: REFUND-REN-000123
  guarantee_payment_id uuid not null references guarantee_payments(id) on delete restrict,
  reservation_id uuid not null references reservations(id) on delete restrict,
  client_id uuid not null references clients(id) on delete restrict,

  amount numeric(10, 2) not null,
  reason text,
  status refund_status not null default 'requested',

  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  admin_notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index refund_requests_reservation_idx on refund_requests (reservation_id);
create index refund_requests_status_idx on refund_requests (status);

-- -----------------------------------------------------------------------------
-- BANK SETTINGS (configuration bancaire — éditable depuis /admin uniquement)
-- Table à une seule ligne (singleton) protégée par RLS.
-- -----------------------------------------------------------------------------

create table bank_settings (
  id integer primary key default 1,
  beneficiary_name text not null default '',
  iban text not null default '',
  bic text not null default '',
  bank_name text not null default '',
  payment_instructions text not null default '',
  default_deposit_amount numeric(10, 2) not null default 0,
  show_on_confirmations boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint bank_settings_singleton check (id = 1)
);

insert into bank_settings (id)
values (1)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- CONTACT MESSAGES
-- -----------------------------------------------------------------------------

create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status contact_status not null default 'new',
  created_at timestamptz not null default now()
);

create index contact_messages_status_idx on contact_messages (status);

-- -----------------------------------------------------------------------------
-- FAVORITES (favoris — identifiés par un id de session anonyme côté client)
-- -----------------------------------------------------------------------------

create table favorites (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  property_id uuid not null references properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (session_id, property_id)
);

-- -----------------------------------------------------------------------------
-- ADMIN LOGS (historique des actions administrateur)
-- -----------------------------------------------------------------------------

create table admin_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null default 'admin',
  action text not null,               -- ex: 'property.create', 'guarantee.validate'
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

create index admin_logs_created_idx on admin_logs (created_at desc);
create index admin_logs_entity_idx on admin_logs (entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- STATUS HISTORY (historique générique des changements de statut)
-- -----------------------------------------------------------------------------

create table status_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,          -- 'viewing_request' | 'reservation' | 'guarantee_payment' | 'refund_request'
  entity_id uuid not null,
  from_status text,
  to_status text not null,
  changed_by text not null default 'system',
  note text,
  created_at timestamptz not null default now()
);

create index status_history_entity_idx on status_history (entity_type, entity_id, created_at desc);

-- -----------------------------------------------------------------------------
-- TRIGGERS : updated_at automatique
-- -----------------------------------------------------------------------------

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_properties_updated_at before update on properties
  for each row execute function set_updated_at();
create trigger trg_clients_updated_at before update on clients
  for each row execute function set_updated_at();
create trigger trg_viewing_requests_updated_at before update on viewing_requests
  for each row execute function set_updated_at();
create trigger trg_reservations_updated_at before update on reservations
  for each row execute function set_updated_at();
create trigger trg_guarantee_payments_updated_at before update on guarantee_payments
  for each row execute function set_updated_at();
create trigger trg_refund_requests_updated_at before update on refund_requests
  for each row execute function set_updated_at();
create trigger trg_bank_settings_updated_at before update on bank_settings
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- STORAGE BUCKET : property-images (public en lecture)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

-- Bucket privé pour les justificatifs de virement (jamais public)
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create or replace function public.save_property_listing(
  listing_id uuid, listing jsonb, photos jsonb, publish boolean, editing boolean, expected_revision timestamptz
) returns text[] language plpgsql set search_path = public, pg_temp as $$
declare
  values_to_save public.properties := jsonb_populate_record(null::public.properties, listing);
  current_revision timestamptz;
  removed_paths text[];
  photo record;
begin
  if editing then
    select updated_at into current_revision from public.properties where id = listing_id for update;
    if not found or current_revision is distinct from expected_revision then
      raise exception 'Listing changed' using errcode = '40001';
    end if;
  else
    insert into public.properties (id, slug) values (listing_id, listing_id::text);
  end if;

  update public.properties set
    price = values_to_save.price,
    price_period = values_to_save.price_period,
    transaction_type = values_to_save.transaction_type,
    bedrooms = values_to_save.bedrooms,
    bathrooms = values_to_save.bathrooms,
    surface = values_to_save.surface,
    floor = values_to_save.floor,
    title = values_to_save.title,
    description = values_to_save.description,
    property_type = values_to_save.property_type,
    availability = values_to_save.availability,
    rental_type = values_to_save.rental_type,
    hot_water = values_to_save.hot_water,
    condition = values_to_save.condition,
    building_age = values_to_save.building_age,
    elevator = values_to_save.elevator,
    furnished = values_to_save.furnished,
    energy_class = values_to_save.energy_class,
    emissions = values_to_save.emissions,
    address = values_to_save.address,
    district = values_to_save.district,
    sub_district = values_to_save.sub_district,
    city = values_to_save.city,
    status = case when publish and status = 'draft' then 'available'::public.property_status else status end,
    is_published = is_published or publish
  where id = listing_id;

  with removed as (
    delete from public.property_photos
    where property_id = listing_id
      and not exists (select 1 from jsonb_array_elements(photos) as p where p->>'id' = property_photos.id::text)
    returning storage_path
  )
  select coalesce(array_agg(storage_path) filter (where storage_path not like 'imagekit:%'), '{}')
  into removed_paths from removed;

  update public.property_photos set is_main = false where property_id = listing_id and is_main;

  for photo in select value as item, (ordinality - 1)::integer as idx
    from jsonb_array_elements(photos) with ordinality
  loop
    update public.property_photos
    set position = photo.idx, is_main = (photo.item->>'is_main')::boolean
    where property_id = listing_id and id = (photo.item->>'id')::uuid;
    if not found then
      if photo.item->>'storage_path' is null or not exists (
        select 1 from storage.objects
        where bucket_id = 'property-images' and name = photo.item->>'storage_path'
      ) then
        raise exception 'Photo unavailable';
      end if;
      insert into public.property_photos (id, property_id, storage_path, url, position, is_main)
      values ((photo.item->>'id')::uuid, listing_id, photo.item->>'storage_path', photo.item->>'url',
              photo.idx, (photo.item->>'is_main')::boolean);
    end if;
  end loop;

  return removed_paths;
end;
$$;
revoke all on function public.save_property_listing(uuid, jsonb, jsonb, boolean, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.save_property_listing(uuid, jsonb, jsonb, boolean, boolean, timestamptz) to service_role;
