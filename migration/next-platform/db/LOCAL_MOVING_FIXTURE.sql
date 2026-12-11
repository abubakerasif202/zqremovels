-- Disposable moving rehearsal only; not a hosted migration.
begin;
do $guard$
begin
  if current_database() !~ '^zq_moving_rehearsal_[a-f0-9]{12}$'
    or inet_server_addr() is distinct from '127.0.0.1'::inet
    or inet_server_port() is distinct from 55418 then
    raise exception 'This fixture requires its dedicated loopback rehearsal database';
  end if;
end
$guard$;

create role zq_moving_fixture_executor nologin;
create role zq_moving_fixture_intake login;
create role zq_moving_fixture_worker login;
create schema zq_moving_fixture;
revoke all on schema zq_moving_fixture from public;
grant usage on schema zq_moving_fixture to zq_moving_fixture_executor, zq_moving_fixture_intake, zq_moving_fixture_worker;
create table zq_moving_fixture.enquiries (
  id uuid primary key,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 32768),
  receipt_at timestamptz not null default clock_timestamp()
);
create table zq_moving_fixture.mock_outbox (
  submission_id uuid not null references zq_moving_fixture.enquiries(id),
  kind text not null check (kind in ('staff-notification', 'customer-acknowledgement')),
  delivered_at timestamptz,
  primary key (submission_id, kind)
);
alter table zq_moving_fixture.enquiries enable row level security;
alter table zq_moving_fixture.enquiries force row level security;
alter table zq_moving_fixture.mock_outbox enable row level security;
alter table zq_moving_fixture.mock_outbox force row level security;
grant select, insert on zq_moving_fixture.enquiries to zq_moving_fixture_executor;
grant select, insert, update on zq_moving_fixture.mock_outbox to zq_moving_fixture_executor;
create policy fixture_enquiries_read on zq_moving_fixture.enquiries for select to zq_moving_fixture_executor using (true);
create policy fixture_enquiries_write on zq_moving_fixture.enquiries for insert to zq_moving_fixture_executor with check (true);
create policy fixture_outbox_executor on zq_moving_fixture.mock_outbox to zq_moving_fixture_executor using (true) with check (true);

create function zq_moving_fixture.admit(candidate_id uuid, lead jsonb)
returns text language plpgsql security definer set search_path = pg_catalog
as $$
begin
  insert into zq_moving_fixture.enquiries (id, payload) values (candidate_id, lead) on conflict do nothing;
  if found then
    insert into zq_moving_fixture.mock_outbox (submission_id, kind) values
      (candidate_id, 'staff-notification'), (candidate_id, 'customer-acknowledgement');
    return 'accepted';
  end if;
  if exists(select 1 from zq_moving_fixture.enquiries where id = candidate_id and payload = lead) then
    return 'duplicate';
  end if;
  return 'conflict';
end
$$;
create function zq_moving_fixture.has_accepted(candidate_id uuid)
returns boolean language sql security definer set search_path = pg_catalog
as $$ select exists (select 1 from zq_moving_fixture.enquiries where id = candidate_id) $$;
-- Mock-only delivery: recording the synthetic outcome is itself the entire operation.
create function zq_moving_fixture.drain_mock()
returns table ("submissionId" uuid, kind text) language sql security definer set search_path = pg_catalog
as $$
  with selected as (
    select job.submission_id, job.kind
    from zq_moving_fixture.mock_outbox job
    where job.delivered_at is null order by job.submission_id, job.kind
    limit 1 for update skip locked
  )
  update zq_moving_fixture.mock_outbox job set delivered_at = clock_timestamp()
  from selected where job.submission_id = selected.submission_id and job.kind = selected.kind
  returning job.submission_id, job.kind
$$;
alter function zq_moving_fixture.admit(uuid,jsonb) owner to zq_moving_fixture_executor;
alter function zq_moving_fixture.has_accepted(uuid) owner to zq_moving_fixture_executor;
alter function zq_moving_fixture.drain_mock() owner to zq_moving_fixture_executor;
revoke all on all functions in schema zq_moving_fixture from public;
grant execute on function zq_moving_fixture.admit(uuid,jsonb), zq_moving_fixture.has_accepted(uuid) to zq_moving_fixture_intake;
grant execute on function zq_moving_fixture.drain_mock() to zq_moving_fixture_worker;
commit;
