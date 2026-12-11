-- Local-only clearance admission and transactional notification outbox.
begin;
create schema zq_clearance;
revoke all on schema zq_clearance from public;

create table zq_clearance.enquiries (
  submission_id uuid primary key,
  payload_digest text not null check (payload_digest ~ '^[0-9a-f]{64}$'),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) between 3 and 32768
  ),
  accepted_at timestamptz not null default clock_timestamp()
);

create table zq_clearance.outbox (
  id bigint generated always as identity primary key,
  submission_id uuid not null references zq_clearance.enquiries(submission_id) on delete restrict,
  kind text not null check (kind in ('staff-notification', 'customer-acknowledgement')),
  status text not null default 'pending' check (status in ('pending', 'leased', 'sent', 'failed')),
  attempts integer not null default 0 check (attempts between 0 and 5),
  available_at timestamptz not null default clock_timestamp(),
  lease_until timestamptz,
  lease_token uuid,
  unique (submission_id, kind),
  check (isfinite(available_at) and (lease_until is null or isfinite(lease_until))),
  check ((status = 'leased') = (lease_token is not null)),
  check ((status = 'leased') = (lease_until is not null))
);
create index clearance_outbox_due on zq_clearance.outbox (available_at, id) where status = 'pending';
create index clearance_outbox_expiry on zq_clearance.outbox (lease_until) where status = 'leased';

-- A trusted application adapter supplies its validated and normalized payload
-- and the matching SHA-256 digest. No provider calls occur in SQL.
create function zq_clearance.admit(p_submission_id uuid, p_digest text, p_payload jsonb)
returns text
language plpgsql
set search_path = pg_catalog
as $$
declare written uuid;
begin
  insert into zq_clearance.enquiries (submission_id, payload_digest, payload)
  values (p_submission_id, p_digest, p_payload)
  on conflict (submission_id) do nothing
  returning submission_id into written;
  if written is not null then
    insert into zq_clearance.outbox (submission_id, kind) values
      (written, 'staff-notification'), (written, 'customer-acknowledgement');
    return 'accepted';
  end if;

  -- Under READ COMMITTED this statement sees the committed competing admission.
  -- Compare payload as well as digest to reject an adapter fingerprint mismatch.
  if exists (select 1 from zq_clearance.enquiries
    where submission_id = p_submission_id and payload_digest = p_digest and payload = p_payload) then
    return 'duplicate';
  end if;
  return 'conflict';
end;
$$;

create function zq_clearance.claim_one()
returns table (id bigint, submission_id uuid, kind text, lease_token uuid, attempts integer)
language plpgsql
set search_path = pg_catalog
as $$
begin
  -- Reclaim an expired lease under the same row-lock protocol as a normal job.
  -- Exhausted rows are terminal, including a crash on the last attempt.
  update zq_clearance.outbox o set status = 'failed', lease_until = null, lease_token = null
  where o.id in (
    select e.id from zq_clearance.outbox e
    where e.status = 'leased' and e.attempts = 5 and e.lease_until <= clock_timestamp()
    order by e.lease_until, e.id limit 10 for update skip locked
  );
  return query
  with candidate as (
    select o.id from zq_clearance.outbox o
    where (o.status = 'pending' and o.available_at <= clock_timestamp())
       or (o.status = 'leased' and o.attempts < 5 and o.lease_until <= clock_timestamp())
    order by o.available_at, o.id limit 1 for update skip locked
  )
  update zq_clearance.outbox o set
    status = 'leased', attempts = o.attempts + 1,
    lease_until = clock_timestamp() + interval '60 seconds', lease_token = gen_random_uuid()
  from candidate c where o.id = c.id
  returning o.id, o.submission_id, o.kind, o.lease_token, o.attempts;
end;
$$;

create function zq_clearance.finish(p_id bigint, p_token uuid, p_sent boolean)
returns boolean
language plpgsql
set search_path = pg_catalog
as $$
begin
  if p_sent is null then raise exception 'delivery outcome is required'; end if;
  perform 1 from zq_clearance.outbox where id = p_id for update;
  update zq_clearance.outbox o set
    status = case when p_sent then 'sent' when o.attempts = 5 then 'failed' else 'pending' end,
    available_at = case when p_sent then o.available_at else clock_timestamp() + interval '1 minute' * o.attempts end,
    lease_until = null, lease_token = null
  where o.id = p_id and o.lease_token = p_token and o.status = 'leased'
    and o.lease_until > clock_timestamp();
  return found;
end;
$$;

alter table zq_clearance.enquiries enable row level security;
alter table zq_clearance.enquiries force row level security;
alter table zq_clearance.outbox enable row level security;
alter table zq_clearance.outbox force row level security;
revoke all on all tables in schema zq_clearance from public;
revoke all on all sequences in schema zq_clearance from public;
revoke all on all functions in schema zq_clearance from public;
-- All functions are invoker-only. Deliberately no application grants/policies.
commit;
