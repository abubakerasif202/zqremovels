begin;

do $test$
declare
  vehicle uuid := gen_random_uuid();
  crew uuid := gen_random_uuid();
  begins timestamptz := clock_timestamp() + interval '1 day';
  finishes timestamptz := begins + interval '4 hours';
  held_until timestamptz := clock_timestamp() + interval '1 hour';
  hold uuid;
  due_hold uuid;
begin
  insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
    values(vehicle, crew, begins, finishes, held_until) returning id into hold;

  begin
    insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
      values(vehicle, gen_random_uuid(), begins, finishes, held_until);
    raise exception 'overlapping vehicle was accepted';
  exception when exclusion_violation then null;
  end;

  begin
    insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
      values(gen_random_uuid(), crew, begins, finishes, held_until);
    raise exception 'overlapping crew was accepted';
  exception when exclusion_violation then null;
  end;

  insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
    values(vehicle, crew, finishes, finishes + interval '1 hour', held_until);

  begin
    update zq_booking.allocations set status = 'expired' where id = hold;
    raise exception 'future hold was expired';
  exception when check_violation then null;
  end;
  begin
    update zq_booking.allocations set ends_at = ends_at + interval '1 hour' where id = hold;
    raise exception 'allocated time was changed directly';
  exception when check_violation then null;
  end;

  update zq_booking.allocations set status = 'confirmed' where id = hold;
  update zq_booking.allocations set status = 'cancelled' where id = hold;
  begin
    update zq_booking.allocations set status = 'held' where id = hold;
    raise exception 'cancelled hold was resurrected';
  exception when check_violation then null;
  end;

  insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
    values(vehicle, crew, begins, finishes, clock_timestamp() + interval '2 seconds') returning id into due_hold;
  perform pg_sleep(2.1);
  begin
    update zq_booking.allocations set status = 'confirmed' where id = due_hold;
    raise exception 'expired hold was confirmed';
  exception when check_violation then null;
  end;
  begin
    insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
      values(vehicle, crew, begins, finishes, held_until);
    raise exception 'stale hold stopped blocking before it was expired';
  exception when exclusion_violation then null;
  end;
  update zq_booking.allocations set status = 'expired' where id = due_hold;
  insert into zq_booking.allocations(vehicle_id, crew_id, starts_at, ends_at, expires_at)
    values(vehicle, crew, begins, finishes, held_until);
end;
$test$;

create role zq_booking_test_ordinary nologin;
set local role zq_booking_test_ordinary;
do $test$
begin
  if has_schema_privilege(current_user, 'zq_booking', 'USAGE') then
    raise exception 'private schema leaked to an ordinary role';
  end if;
  begin
    perform count(*) from zq_booking.allocations;
    raise exception 'ordinary role saw private allocations';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;
-- Even an intentional schema/table grant must not bypass forced default-deny RLS.
grant usage on schema zq_booking to zq_booking_test_ordinary;
grant select on zq_booking.allocations to zq_booking_test_ordinary;
set local role zq_booking_test_ordinary;
do $test$
begin
  if exists(select 1 from zq_booking.allocations) then
    raise exception 'ordinary role crossed default-deny RLS';
  end if;
end;
$test$;
rollback;
