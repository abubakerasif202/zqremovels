\set ON_ERROR_STOP on
begin;
do $$
declare
  v_vehicle uuid := gen_random_uuid();
  v_crew uuid := gen_random_uuid();
  v_start timestamptz := clock_timestamp() + interval '1 hour';
  v_token text;
  v_replacement text;
  v_due text;
begin
  v_token := zq_booking.new_hold(v_vehicle, v_crew, v_start, v_start + interval '1 hour', clock_timestamp() + interval '1 minute');
  if v_token !~ '^[0-9a-f]{64}$' then raise exception 'invalid capability format'; end if;
  if zq_booking.hold_action(v_token, 'read') is distinct from 'held' then raise exception 'expected held'; end if;
  if zq_booking.hold_action(repeat('a', 64), 'confirm') is not null then raise exception 'unknown token disclosed state'; end if;
  if zq_booking.hold_action(v_token || 'x', 'cancel') is not null then raise exception 'malformed token was accepted'; end if;
  if zq_booking.hold_action(v_token, 'confirm') is distinct from 'confirmed'
    or zq_booking.hold_action(v_token, 'confirm') is distinct from 'confirmed' then raise exception 'confirmation not idempotent'; end if;

  begin
    perform zq_booking.new_hold(v_vehicle, gen_random_uuid(), v_start, v_start + interval '1 hour', clock_timestamp() + interval '1 minute');
    raise exception 'double vehicle allocation';
  exception when exclusion_violation then null; end;
  begin
    perform zq_booking.new_hold(gen_random_uuid(), v_crew, v_start, v_start + interval '1 hour', clock_timestamp() + interval '1 minute');
    raise exception 'double crew allocation';
  exception when exclusion_violation then null; end;

  if zq_booking.hold_action(v_token, 'cancel') is distinct from 'cancelled'
    or zq_booking.hold_action(v_token, 'confirm') is distinct from 'cancelled' then raise exception 'cancelled hold resurrected'; end if;
  v_due := zq_booking.new_hold(v_vehicle, v_crew, v_start, v_start + interval '1 hour', clock_timestamp() + interval '0.5 seconds');
  perform pg_sleep(0.6);
  v_replacement := zq_booking.new_hold(v_vehicle, v_crew, v_start, v_start + interval '1 hour', clock_timestamp() + interval '1 minute');
  if zq_booking.hold_action(v_due, 'confirm') is distinct from 'expired'
    or zq_booking.hold_action(v_replacement, 'read') is distinct from 'held' then raise exception 'expiry/replacement invalid'; end if;
  if exists (
    select 1 from zq_booking.access_capabilities
    where token_digest = convert_to(v_token, 'UTF8')
  ) then raise exception 'stored raw capability'; end if;
end
$$;

create role zq_booking_test_denied nologin;
grant usage on schema zq_booking to zq_booking_test_denied;
set local role zq_booking_test_denied;
do $$
begin
  begin
    perform zq_booking.hold_action(repeat('a', 64), 'read');
    raise exception 'unprivileged workflow execution permitted';
  exception when insufficient_privilege then null; end;
  begin
    perform token_digest from zq_booking.access_capabilities;
    raise exception 'unprivileged digest access permitted';
  exception when insufficient_privilege then null; end;
end
$$;
reset role;
rollback;
