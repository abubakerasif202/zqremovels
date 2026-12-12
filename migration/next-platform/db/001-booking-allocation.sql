-- Draft booking allocation foundation. Apply only through an approved migration.
begin;
create extension if not exists btree_gist;
create schema zq_booking;
revoke all on schema zq_booking from public;

create table zq_booking.allocations (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null,
  crew_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'held'
    check (status in ('held', 'confirmed', 'expired', 'cancelled')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  check (isfinite(starts_at) and isfinite(ends_at) and isfinite(expires_at)
    and isfinite(created_at) and starts_at < ends_at
    and created_at < expires_at and expires_at <= starts_at),
  constraint allocations_no_vehicle_overlap exclude using gist (
    vehicle_id with =, tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('held', 'confirmed')),
  constraint allocations_no_crew_overlap exclude using gist (
    crew_id with =, tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('held', 'confirmed'))
);
create index allocations_due_holds on zq_booking.allocations (expires_at) where status = 'held';

create function zq_booking.guard_allocation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $guard$
declare
  checked_at timestamptz := clock_timestamp();
begin
  if tg_op = 'INSERT' then
    if new.status <> 'held' or new.expires_at <= checked_at then
      raise exception 'allocation requires a fresh hold' using errcode = '23514';
    end if;
    new.created_at := checked_at;
    return new;
  end if;

  if (new.id, new.vehicle_id, new.crew_id, new.starts_at, new.ends_at, new.created_at, new.expires_at)
    is distinct from
    (old.id, old.vehicle_id, old.crew_id, old.starts_at, old.ends_at, old.created_at, old.expires_at) then
    raise exception 'allocation identity and time are immutable' using errcode = '23514';
  end if;

  if new.status = old.status then return new; end if;
  if (old.status = 'held' and new.status = 'confirmed' and old.expires_at > checked_at)
    or (old.status = 'held' and new.status = 'expired' and old.expires_at <= checked_at)
    or (old.status in ('held', 'confirmed') and new.status = 'cancelled') then
    return new;
  end if;
  raise exception 'invalid allocation transition' using errcode = '23514';
end;
$guard$;
create trigger guard_allocation before insert or update on zq_booking.allocations
  for each row execute function zq_booking.guard_allocation();

-- The exclusion index can block between BEFORE INSERT and the actual write.
-- Recheck after exclusion resolution so a stale hold cannot be admitted.
create function zq_booking.guard_insert_completion()
returns trigger
language plpgsql
set search_path = pg_catalog
as $guard$
begin
  if new.expires_at <= clock_timestamp() then
    raise exception 'allocation hold expired during insertion' using errcode = '23514';
  end if;
  return null;
end;
$guard$;
create trigger guard_insert_completion after insert on zq_booking.allocations
  for each row execute function zq_booking.guard_insert_completion();
revoke all on all tables in schema zq_booking from public;
revoke execute on all functions in schema zq_booking from public;
alter table zq_booking.allocations enable row level security;
alter table zq_booking.allocations force row level security;
-- No access grants or policies: future explicit server binding required.
commit;
