-- Disposable local fixture only; never include in hosted migrations.
begin;
do $guard$
begin
  if current_database() !~ '^zq_clearance_rehearsal_[a-f0-9]{12}$'
    or inet_server_addr() is distinct from '127.0.0.1'::inet
    or inet_server_port() is distinct from 55417 then
    raise exception 'This fixture requires its dedicated loopback rehearsal database';
  end if;
end
$guard$;

create role zq_fixture_executor nologin;
create role zq_fixture_intake login;
create role zq_fixture_worker login;
create schema zq_fixture;
revoke all on schema zq_fixture from public;
grant usage on schema zq_fixture to zq_fixture_intake, zq_fixture_worker, zq_fixture_executor;
grant usage on schema zq_clearance to zq_fixture_executor;
grant select, insert on zq_clearance.enquiries to zq_fixture_executor;
grant select, insert, update on zq_clearance.outbox to zq_fixture_executor;
grant usage on sequence zq_clearance.outbox_id_seq to zq_fixture_executor;
grant execute on function zq_clearance.admit(uuid, text, jsonb), zq_clearance.claim_one(),
  zq_clearance.finish(bigint, uuid, boolean) to zq_fixture_executor;
create policy fixture_enquiries_read on zq_clearance.enquiries for select to zq_fixture_executor using (true);
create policy fixture_enquiries_insert on zq_clearance.enquiries for insert to zq_fixture_executor with check (true);
create policy fixture_outbox_executor on zq_clearance.outbox to zq_fixture_executor using (true) with check (true);

create table zq_fixture.mock_receipts (
  outbox_id bigint primary key references zq_clearance.outbox(id),
  kind text not null,
  delivered_at timestamptz not null default clock_timestamp()
);
grant insert, select on zq_fixture.mock_receipts to zq_fixture_executor;

create function zq_fixture.admit(uuid, text, jsonb)
returns text language sql security definer set search_path = pg_catalog
as $$ select zq_clearance.admit($1, $2, $3) $$;

create function zq_fixture.claim()
returns table (id text, "submissionId" uuid, kind text, token uuid, attempts integer)
language sql security definer set search_path = pg_catalog
as $$ select id::text, submission_id, kind, lease_token, attempts from zq_clearance.claim_one() $$;

create function zq_fixture.complete(job bigint, token uuid, delivered boolean)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if not zq_clearance.finish(job, token, delivered) then
    return false;
  end if;
  if delivered then
    insert into zq_fixture.mock_receipts (outbox_id, kind)
      select id, kind from zq_clearance.outbox where id = job
      on conflict (outbox_id) do nothing;
  end if;
  return true;
end
$$;

alter function zq_fixture.admit(uuid,text,jsonb) owner to zq_fixture_executor;
alter function zq_fixture.claim() owner to zq_fixture_executor;
alter function zq_fixture.complete(bigint,uuid,boolean) owner to zq_fixture_executor;
revoke all on all functions in schema zq_fixture from public;
grant execute on function zq_fixture.admit(uuid,text,jsonb) to zq_fixture_intake;
grant execute on function zq_fixture.claim(), zq_fixture.complete(bigint,uuid,boolean) to zq_fixture_worker;
create function zq_fixture.has_accepted(uuid)
returns boolean language sql security definer set search_path = pg_catalog
as $$ select exists(select 1 from zq_clearance.enquiries where submission_id = $1) $$;
alter function zq_fixture.has_accepted(uuid) owner to zq_fixture_executor;
revoke all on function zq_fixture.has_accepted(uuid) from public;
grant execute on function zq_fixture.has_accepted(uuid) to zq_fixture_intake;
commit;
