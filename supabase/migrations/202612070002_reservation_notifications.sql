begin;

alter table public.reservations
  add column if not exists submission_key uuid unique,
  add column if not exists fee_amount numeric(10,2),
  add column if not exists contact_data jsonb;

alter table public.viewing_requests
  add column if not exists submission_key uuid unique;

create table public.reservation_notifications (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  reference text not null references public.request_submissions(reference),
  notification_type text not null check (notification_type in ('viewing', 'reservation_payment')),
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed')),
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  next_attempt_at timestamptz default now(),
  lease_until timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (notification_type, request_id)
);

create index reservation_notifications_due_idx
  on public.reservation_notifications(next_attempt_at)
  where status in ('pending', 'failed') and next_attempt_at is not null;

create index reservation_notifications_lease_idx
  on public.reservation_notifications(lease_until) where status = 'sending';

create table public.reservation_notification_attempts (
  notification_id uuid not null references public.reservation_notifications(id),
  attempt integer not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  error_code text,
  primary key (notification_id, attempt)
);

create table public.admin_mail_test_limit (
  id integer primary key check (id = 1),
  last_attempt_at timestamptz not null
);

alter table public.reservation_notifications enable row level security;
alter table public.reservation_notification_attempts enable row level security;
alter table public.admin_mail_test_limit enable row level security;
revoke all on public.reservation_notifications, public.reservation_notification_attempts, public.admin_mail_test_limit from public, anon, authenticated;
grant select, insert, update on public.reservation_notifications, public.reservation_notification_attempts, public.admin_mail_test_limit to service_role;
grant select, insert on public.request_submissions to service_role;
grant insert on public.status_history to service_role;

create function public.queue_reservation_notification() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
declare
  request_kind text;
  history_kind text;
  submission jsonb;
  listing jsonb;
begin
  select jsonb_build_object('title', p.title, 'address', p.address, 'city', p.city,
    'postalCode', p.postal_code, 'monthlyRent', case when p.price_period = 'mois' then p.price end)
    into listing from public.properties p where p.id = new.property_id;

  select jsonb_build_object('firstName', c.first_name, 'lastName', c.last_name, 'email', c.email, 'phone', c.phone)
    into submission from public.clients c where c.id = new.client_id;

  if tg_table_name = 'viewing_requests' then
    request_kind := 'viewing';
    history_kind := 'viewing_request';
    submission := submission || coalesce(new.contract_data, '{}'::jsonb) ||
      jsonb_build_object('requestedDate', new.requested_date, 'requestedTimeSlot', new.requested_time_slot);
  else
    request_kind := 'reservation_payment';
    history_kind := 'reservation';
    submission := submission || coalesce(new.contact_data, '{}'::jsonb) || jsonb_build_object(
      'desiredMoveInDate', new.desired_move_in_date, 'durationMonths', new.duration_months,
      'occupantsCount', new.occupants_count, 'hasPets', new.has_pets, 'profession', new.profession,
      'monthlyIncome', new.monthly_income, 'employmentContract', new.employment_contract,
      'originCity', new.origin_city, 'message', new.message
    );
  end if;

  insert into public.request_submissions (request_type, source_id, reference, property_id, client_id, form_data, created_at)
    values (request_kind, new.id, new.reference, new.property_id, new.client_id,
      submission || jsonb_build_object('listing', listing, 'reservationFee', new.fee_amount), new.created_at);

  insert into public.reservation_notifications (request_id, reference, notification_type, created_at)
    values (new.id, new.reference, request_kind, new.created_at);

  insert into public.status_history (entity_type, entity_id, to_status, changed_by)
    values (history_kind, new.id, new.status::text, 'client');
  return new;
end;
$$;

create trigger queue_viewing_alert after insert on public.viewing_requests
for each row when (new.submission_key is not null) execute function public.queue_reservation_notification();
create trigger queue_reservation_alert after insert on public.reservations
for each row when (new.submission_key is not null) execute function public.queue_reservation_notification();

create function public.claim_reservation_notification()
returns setof public.reservation_notifications
language plpgsql set search_path = pg_catalog, public as $$
declare
  job public.reservation_notifications;
begin
  -- Close attempts left open by interrupted workers before they can be retried.
  for job in select * from public.reservation_notifications
    where status = 'sending' and lease_until <= now()
    order by lease_until limit 20 for update skip locked
  loop
    update public.reservation_notification_attempts
      set finished_at = now(), error_code = 'worker_interrupted'
      where notification_id = job.id and attempt = job.attempts;
    update public.reservation_notifications
      set status = 'failed', last_error = 'worker_interrupted', lease_until = null,
      next_attempt_at = case when job.attempts < job.max_attempts then
        now() + make_interval(mins => (array[1,5,15,60])[least(4, greatest(1, job.attempts - job.max_attempts + 5))]) end
      where id = job.id;
  end loop;

  select * into job from public.reservation_notifications
    where status in ('pending', 'failed') and next_attempt_at <= now() and attempts < max_attempts
    order by next_attempt_at, id limit 1 for update skip locked;
  if not found then return; end if;

  update public.reservation_notifications
    set status = 'sending', attempts = attempts + 1, lease_until = now() + interval '2 minutes',
      next_attempt_at = null
    where id = job.id returning * into job;

  insert into public.reservation_notification_attempts (notification_id, attempt)
    values (job.id, job.attempts);
  return next job;
end;
$$;

create function public.finish_reservation_notification(job_id uuid, attempt_number integer, accepted boolean, failure_code text)
returns boolean language plpgsql set search_path = pg_catalog, public as $$
declare
  job public.reservation_notifications;
begin
  if accepted then
    failure_code := case when failure_code = 'partial_rejection' then failure_code end;
  elsif failure_code is null or failure_code not in
    ('not_configured', 'invalid_recipient', 'smtp_auth', 'smtp_connection', 'smtp_timeout',
     'smtp_rejected', 'delivery_failed', 'snapshot_unavailable') then
    failure_code := 'delivery_failed';
  end if;

  update public.reservation_notifications set
    status = case when accepted then 'sent' else 'failed' end,
    sent_at = case when accepted then now() end,
    last_error = failure_code, lease_until = null,
    next_attempt_at = case when not accepted and attempts < max_attempts then
      now() + make_interval(mins => (array[1,5,15,60])[least(4, greatest(1, attempts - max_attempts + 5))]) end
    where id = job_id and attempts = attempt_number and status = 'sending'
    returning * into job;
  if not found then return false; end if;

  update public.reservation_notification_attempts set finished_at = now(), error_code = failure_code
    where notification_id = job_id and attempt = attempt_number;
  return true;
end;
$$;

create function public.reserve_admin_mail_test() returns boolean
language plpgsql set search_path = pg_catalog, public as $$
begin
  insert into public.admin_mail_test_limit as limits (id, last_attempt_at) values (1, now())
    on conflict (id) do update set last_attempt_at = excluded.last_attempt_at
    where limits.last_attempt_at <= now() - interval '5 minutes';
  return found;
end;
$$;

revoke all on function public.queue_reservation_notification(), public.claim_reservation_notification(),
  public.finish_reservation_notification(uuid, integer, boolean, text), public.reserve_admin_mail_test()
  from public, anon, authenticated;
grant execute on function public.claim_reservation_notification(),
  public.finish_reservation_notification(uuid, integer, boolean, text), public.reserve_admin_mail_test()
  to service_role;

notify pgrst, 'reload schema';

commit;
