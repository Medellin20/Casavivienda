alter type public.property_type add value if not exists 'villa';
alter type public.property_type add value if not exists 'terrain';

alter table public.properties rename column monthly_price to price;
alter table public.properties rename column surface_m2 to surface;
alter table public.properties rename column neighborhood to district;
alter table public.properties rename column has_elevator to elevator;
alter table public.properties rename column is_furnished to furnished;
alter table public.properties rename column emissions_amount to emissions;
alter table public.properties rename column energy_label to energy_class;
alter table public.properties rename column maintenance_condition to condition;
alter table public.property_images rename to property_photos;
alter table public.property_photos rename column sort_order to position;
alter table public.property_photos rename column is_primary to is_main;

drop trigger if exists trg_single_primary_image on public.property_photos;
drop function if exists public.enforce_single_primary_image();

alter table public.properties
  add column price_period text check (price_period in ('mois', 'semaine', 'nuit', 'total')),
  add column transaction_type text check (transaction_type in ('Location', 'Vente')),
  add column availability text check (availability in ('Sans restriction', 'Immédiate', 'À partir d''une date')),
  add column sub_district text;

alter table public.properties
  alter column price drop not null,
  alter column price drop default,
  alter column bedrooms drop not null,
  alter column bedrooms drop default,
  alter column bathrooms drop not null,
  alter column bathrooms drop default,
  alter column surface type numeric,
  alter column surface drop not null,
  alter column surface drop default,
  alter column floor drop not null,
  alter column floor drop default,
  alter column title drop not null,
  alter column title drop default,
  alter column description drop not null,
  alter column description drop default,
  alter column property_type drop not null,
  alter column property_type drop default,
  alter column rental_type drop not null,
  alter column rental_type drop default,
  alter column hot_water drop not null,
  alter column hot_water drop default,
  alter column condition drop not null,
  alter column condition drop default,
  alter column building_age drop not null,
  alter column building_age drop default,
  alter column elevator drop not null,
  alter column elevator drop default,
  alter column furnished drop not null,
  alter column furnished drop default,
  alter column energy_class drop not null,
  alter column energy_class drop default,
  alter column emissions drop not null,
  alter column emissions drop default,
  alter column address drop not null,
  alter column address drop default,
  alter column district drop not null,
  alter column district drop default,
  alter column city drop not null,
  alter column city drop default;

alter table public.properties
  alter column service_charges drop not null,
  alter column service_charges drop default,
  alter column deposit_amount drop not null,
  alter column deposit_amount drop default,
  alter column viewing_fee drop not null,
  alter column viewing_fee drop default,
  alter column contract_type drop not null,
  alter column contract_type drop default,
  alter column interior_type drop not null,
  alter column interior_type drop default,
  alter column construction_type drop not null,
  alter column construction_type drop default,
  alter column has_balcony drop not null,
  alter column has_balcony drop default,
  alter column has_terrace drop not null,
  alter column has_terrace drop default,
  alter column has_parking drop not null,
  alter column has_parking drop default,
  alter column has_garage drop not null,
  alter column has_garage drop default,
  alter column has_garden drop not null,
  alter column has_garden drop default,
  alter column minimum_stay_months drop not null,
  alter column minimum_stay_months drop default;

-- Les anciennes valeurs restent consultables et les correspondances certaines
-- sont reprises dans les champs du formulaire.
update public.properties set
  price_period = case when price is not null then 'mois' end,
  availability = case when available_from is not null then 'À partir d''une date' end,
  elevator = nullif(elevator, false),
  furnished = nullif(furnished, false),
  energy_class = case when upper(trim(energy_class)) ~ '^[A-G]$' then upper(trim(energy_class)) end,
  condition = case condition
    when 'Casi nuevo' then 'Très bon'
    when 'Excellent' then 'Très bon'
    when 'Bien' then 'Bon'
    when 'À rafraîchir' then 'À rénover'
    else condition
  end,
  title = case when trim(title) <> '' then title end,
  description = case when trim(description) <> '' then description end,
  city = case when trim(city) <> '' then city end;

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
