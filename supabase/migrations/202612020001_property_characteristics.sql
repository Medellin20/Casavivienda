alter table public.properties
  add column if not exists availability_details text,
  add column if not exists rental_type text,
  add column if not exists orientation text,
  add column if not exists hot_water text,
  add column if not exists heating text,
  add column if not exists building_age text,
  add column if not exists energy_consumption numeric check (energy_consumption >= 0),
  add column if not exists emissions_label text check (emissions_label in ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
  add column if not exists emissions_amount numeric check (emissions_amount >= 0);
