-- Deploy the receipt-aware worker before enabling new customer jobs.
begin;
alter table public.reservation_notifications
  add column audience text not null default 'admin' check (audience in ('admin', 'customer')),
  drop constraint reservation_notifications_notification_type_request_id_key,
  add unique (notification_type, request_id, audience);

-- The original trigger already creates one admin job per new form submission.
-- Separate jobs keep retries independent and leave historical requests untouched.
create function public.queue_customer_receipt() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
begin
  insert into public.reservation_notifications (request_id, reference, notification_type, created_at, audience)
    values (new.request_id, new.reference, new.notification_type, new.created_at, 'customer');
  return new;
end;
$$;

create trigger queue_customer_receipt after insert on public.reservation_notifications
for each row when (new.audience = 'admin') execute function public.queue_customer_receipt();
notify pgrst, 'reload schema';
commit;
