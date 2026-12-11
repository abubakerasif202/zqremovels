# Clearance admission/outbox rehearsal (002)

This isolated SQL slice pairs one normalized enquiry with two notification
intents in the same transaction. It neither serves an API nor sends email.
Do not use the live credentials or run this against hosted ZQ.

- Use a trusted server adapter for validation, consent, normalized payload and
  a SHA-256 digest. The admission function returns accepted, duplicate or
  conflict. Admission compares both digest and JSONB payload; the immutable UUID
  submitted by the adapter is the replay key. Use normal READ COMMITTED; a
  stricter isolation level can require transaction retries.
- An invoker with deliberately assigned access can claim one eligible job with
  SKIP LOCKED. The lease token fences a stale worker. Attempts are limited to
  five, retries back off one minute times the attempt number, expired jobs are
  reclaimable, and an expired final lease is terminal. These constants are
  fixture policy, not an approved customer communication SLA.
- Claim and commit before calling a mock provider. A worker crash after delivery
  but before marking the lease sent can cause delivery to be attempted again.
  Use a stable downstream provider idempotency key based on the outbox job ID
  before deployment; this does not claim exactly-once delivery.
- Forced RLS, invoker-only functions and no policies/grants leave this migration
  fail-closed. A preceding schema migration remains required. Before activation,
  design separate least-privilege intake/worker roles, lookup authorization,
  redaction/retention and audit controls for raw personal data, provider retry
  policy, durable rate limits, and run against a version-matched isolated Supabase
  environment. Plain PostgreSQL does not verify Supabase Auth/RLS parity.

For an explicitly established disposable local PostgreSQL listener on
127.0.0.1:55417, run from this directory (Node 22.23.5 for the concurrency check):

```powershell
Get-ChildItem Env: | Where-Object Name -Match '^PG' | ForEach-Object { Remove-Item -LiteralPath ("Env:"+$_.Name) }
$db = 'zq_clearance_rehearsal_' + [guid]::NewGuid().ToString('N').Substring(0,12)
$local = @('-X','-w','-h','127.0.0.1','-p','55417','-U','zq_rehearsal','-v','ON_ERROR_STOP=1')
psql @local -d postgres -c "CREATE DATABASE $db"
psql @local -d $db -f 001-booking-allocation.sql -f 002-clearance-outbox.sql -f clearance-outbox.test.sql
node clearance-outbox-concurrency.test.mjs $db
```

Abort after any nonzero command. The SQL tests roll back their fixtures. The
concurrency test intentionally commits isolated synthetic rows; discard the
disposable rehearsal database after completion. Never run on an existing app
database.
