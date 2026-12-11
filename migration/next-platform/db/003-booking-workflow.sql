-- Booking capability workflow. Local rehearsal only; no grants or external calls.
begin;

create table zq_booking.access_capabilities (
  allocation_id uuid primary key references zq_booking.allocations(id),
  token_digest bytea not null unique check (octet_length(token_digest) = 32)
);
revoke all on zq_booking.access_capabilities from public;
alter table zq_booking.access_capabilities enable row level security;
alter table zq_booking.access_capabilities force row level security;

-- Times and resource IDs are trusted server choices, never client assertions.
create function zq_booking.new_hold(p_vehicle uuid, p_crew uuid, p_starts timestamptz,
  p_ends timestamptz, p_expires timestamptz)
returns text
language plpgsql
set search_path = pg_catalog
as $fn$
declare
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_id uuid;
begin
  -- Materialize expiry only for overlapping resources in this request. The
  -- exclusion index still arbitrates races with newly inserted allocations.
  with due as (
    select a.id from zq_booking.allocations a
    where a.status = 'held' and a.expires_at <= clock_timestamp()
      and (a.vehicle_id = p_vehicle or a.crew_id = p_crew)
      and a.starts_at < p_ends and a.ends_at > p_starts
    order by a.id for update
  )
  update zq_booking.allocations a set status = 'expired'
  from due where a.id = due.id;

  insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
  values (p_vehicle, p_crew, p_starts, p_ends, p_expires)
  returning id into v_id;
  insert into zq_booking.access_capabilities(allocation_id, token_digest)
  values (v_id, sha256(convert_to(v_token, 'UTF8')));
  return v_token;
end;
$fn$;

-- NULL deliberately conflates malformed and non-existent capabilities.
-- Actions return only state, never allocation/resource identifiers.
create function zq_booking.hold_action(p_token text, p_action text)
returns text
language plpgsql
set search_path = pg_catalog
as $fn$
declare
  v_id uuid;
  v_status text;
  v_expires timestamptz;
  v_starts timestamptz;
begin
  if p_token is null or length(p_token) <> 64 or p_token !~ '^[0-9a-f]{64}$'
     or p_action is null or p_action not in ('read', 'confirm', 'cancel') then
    return null;
  end if;

  select a.id, a.status, a.expires_at, a.starts_at
    into v_id, v_status, v_expires, v_starts
    from zq_booking.access_capabilities c
    join zq_booking.allocations a on a.id = c.allocation_id
    where c.token_digest = sha256(convert_to(p_token, 'UTF8'))
    for update of a;
  if not found then return null; end if;

  -- Observe the time after acquiring the row lock, not at request/transaction start.
  if v_status = 'held' and v_expires <= clock_timestamp() then
    update zq_booking.allocations set status = 'expired' where id = v_id;
    return 'expired';
  end if;
  if p_action = 'confirm' and v_status = 'held' then
    begin
      update zq_booking.allocations set status = 'confirmed' where id = v_id;
      return 'confirmed';
    exception when check_violation then
      -- 001's trigger is the final expiry authority if the deadline crosses
      -- between our check and the write.
      if clock_timestamp() < v_expires then raise; end if;
      update zq_booking.allocations set status = 'expired' where id = v_id;
      return 'expired';
    end;
  end if;
  if p_action = 'cancel' and v_status in ('held', 'confirmed') and clock_timestamp() < v_starts then
    update zq_booking.allocations set status = 'cancelled' where id = v_id and starts_at > clock_timestamp();
    if found then return 'cancelled'; end if;
  end if;
  return v_status;
end;
$fn$;

revoke execute on function zq_booking.new_hold(uuid, uuid, timestamptz, timestamptz, timestamptz) from public;
revoke execute on function zq_booking.hold_action(text, text) from public;
commit;
