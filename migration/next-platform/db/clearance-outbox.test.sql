-- Fixtures only. Roll back all changes, including the test role.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '20s';

do $$
declare
  key_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  key_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  digest_a text := repeat('a', 64);
  first_job record;
  second_job record;
  reclaimed record;
begin
  if zq_clearance.admit(key_a, digest_a, '{"fixture":"a"}') <> 'accepted'
     or zq_clearance.admit(key_a, digest_a, '{"fixture":"a"}') <> 'duplicate'
     or zq_clearance.admit(key_a, digest_a, '{"fixture":"changed"}') <> 'conflict'
     or zq_clearance.admit(key_a, repeat('b',64), '{"fixture":"a"}') <> 'conflict'
     or zq_clearance.admit(key_b, digest_a, '{"fixture":"a"}') <> 'accepted'
  then raise exception 'unexpected admission classification'; end if;
  if (select count(*) from zq_clearance.enquiries) <> 2
     or (select count(*) from zq_clearance.outbox) <> 4
  then raise exception 'admission should create exactly two jobs'; end if;

  select * into strict first_job from zq_clearance.claim_one();
  if first_job.attempts <> 1 or zq_clearance.finish(first_job.id, gen_random_uuid(), true)
     or not zq_clearance.finish(first_job.id, first_job.lease_token, false)
  then raise exception 'fencing or retry failed'; end if;
  if not exists (select 1 from zq_clearance.outbox where id = first_job.id
        and status = 'pending' and available_at > clock_timestamp())
  then raise exception 'expected backoff'; end if;

  select * into strict second_job from zq_clearance.claim_one();
  if first_job.id = second_job.id then raise exception 'early retry'; end if;
  update zq_clearance.outbox set lease_until = clock_timestamp() - interval '1 second',
    available_at = clock_timestamp() - interval '1 minute' where id = second_job.id;
  if zq_clearance.finish(second_job.id, second_job.lease_token, true)
  then raise exception 'expired lease accepted'; end if;
  select * into strict reclaimed from zq_clearance.claim_one();
  if reclaimed.id <> second_job.id or reclaimed.lease_token = second_job.lease_token
     or reclaimed.attempts <> 2 or zq_clearance.finish(second_job.id, second_job.lease_token, true)
     or not zq_clearance.finish(reclaimed.id, reclaimed.lease_token, true)
  then raise exception 'reclaim lifecycle failed'; end if;

  select * into strict second_job from zq_clearance.claim_one();
  update zq_clearance.outbox set attempts = 5, lease_until = clock_timestamp() - interval '1 second'
    where id = second_job.id;
  perform zq_clearance.claim_one();
  if not exists (select 1 from zq_clearance.outbox where id = second_job.id and status = 'failed')
  then raise exception 'expired final attempt did not dead-letter'; end if;
end $$;

create function pg_temp.reject_job() returns trigger language plpgsql as $$
begin
  if new.kind = 'customer-acknowledgement' then raise exception 'intentional outbox failure'; end if;
  return new;
end $$;
create trigger force_fixture_failure before insert on zq_clearance.outbox
for each row execute function pg_temp.reject_job();
do $$
declare fail_id uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
begin
  begin
    perform zq_clearance.admit(fail_id, repeat('c', 64), '{"fixture":"rollback"}');
    raise exception 'admission unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm <> 'intentional outbox failure' then raise; end if;
  end;
  if exists (select 1 from zq_clearance.enquiries where submission_id = fail_id)
     or exists (select 1 from zq_clearance.outbox where submission_id = fail_id)
  then raise exception 'partial admission committed'; end if;
end $$;

create role zq_clearance_fixture_visitor;
do $$
begin
  if has_schema_privilege('zq_clearance_fixture_visitor', 'zq_clearance', 'usage')
     or has_function_privilege('zq_clearance_fixture_visitor', 'zq_clearance.admit(uuid,text,jsonb)', 'execute')
     or has_table_privilege('zq_clearance_fixture_visitor', 'zq_clearance.enquiries', 'select')
  then raise exception 'unexpected public permissions'; end if;
end $$;
grant usage on schema zq_clearance to zq_clearance_fixture_visitor;
grant select on zq_clearance.enquiries, zq_clearance.outbox to zq_clearance_fixture_visitor;
set local role zq_clearance_fixture_visitor;
do $$
begin
  if (select count(*) from zq_clearance.enquiries) <> 0
     or (select count(*) from zq_clearance.outbox) <> 0
  then raise exception 'RLS disclosed rows'; end if;
end $$;
reset role;
rollback;
