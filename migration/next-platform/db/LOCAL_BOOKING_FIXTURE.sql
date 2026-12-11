-- Disposable fixture only. Apply 001 and 003 first; not a hosted migration.
begin;
do $guard$
begin
  if current_database() !~ '^zq_booking_rehearsal_[a-f0-9]{12}$'
    or inet_server_addr() is distinct from '127.0.0.1'::inet
    or inet_server_port() is distinct from 55419 then
    raise exception 'Requires the dedicated loopback booking rehearsal database';
  end if;
end
$guard$;
create role zq_booking_fixture_executor nologin noinherit;
create role zq_booking_fixture_app login noinherit;
create schema zq_booking_fixture;
revoke all on schema zq_booking_fixture from public;
grant usage, create on schema zq_booking_fixture to zq_booking_fixture_executor;
grant usage on schema zq_booking_fixture to zq_booking_fixture_app;
grant usage on schema zq_booking to zq_booking_fixture_executor;
grant select, insert, update (status) on zq_booking.allocations to zq_booking_fixture_executor;
grant select, insert on zq_booking.access_capabilities to zq_booking_fixture_executor;
create policy fixture_allocations on zq_booking.allocations to zq_booking_fixture_executor using (true) with check (true);
create policy fixture_capabilities on zq_booking.access_capabilities to zq_booking_fixture_executor using (true) with check (true);
grant execute on function zq_booking.new_hold(uuid, uuid, timestamptz, timestamptz, timestamptz) to zq_booking_fixture_executor;
grant execute on function zq_booking.hold_action(text, text) to zq_booking_fixture_executor;

create function zq_booking_fixture.hold(p_starts timestamptz, p_minutes integer)
returns json
language plpgsql security definer set search_path = pg_catalog as $fn$
declare
  expires_at timestamptz := clock_timestamp() + interval '5 minutes';
  token text;
begin
  if p_starts is null or not isfinite(p_starts) or p_starts <= expires_at
    or p_starts > expires_at + interval '366 days'
    or p_minutes is null or p_minutes not between 240 and 1500 then
    return json_build_object('status', 'invalid');
  end if;
  token := zq_booking.new_hold('d2020000-0000-4000-8000-000000000001'::uuid,
    'd2020000-0000-4000-8000-000000000002'::uuid, p_starts,
    p_starts + make_interval(mins => p_minutes), expires_at);
  return json_build_object('status', 'held', 'token', token, 'expiresAt', expires_at);
exception when exclusion_violation then
  return json_build_object('status', 'conflict');
end;
$fn$;

create function zq_booking_fixture.act(p_token text, p_action text)
returns text language sql security definer set search_path = pg_catalog as $fn$
  select case when p_action in ('confirm', 'cancel') then zq_booking.hold_action(p_token, p_action) end;
$fn$;
alter function zq_booking_fixture.hold(timestamptz, integer) owner to zq_booking_fixture_executor;
alter function zq_booking_fixture.act(text, text) owner to zq_booking_fixture_executor;
revoke create on schema zq_booking_fixture from zq_booking_fixture_executor;
revoke execute on all functions in schema zq_booking_fixture from public;
grant execute on function zq_booking_fixture.hold(timestamptz, integer) to zq_booking_fixture_app;
grant execute on function zq_booking_fixture.act(text, text) to zq_booking_fixture_app;
commit;
