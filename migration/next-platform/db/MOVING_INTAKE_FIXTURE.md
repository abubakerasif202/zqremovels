# Moving intake — local synthetic rehearsal

The moving endpoint remains closed without an explicit `ZQ_MOVING_LOCAL_DB`
matching `zq_moving_rehearsal_<12 lowercase hex>`. Hosted Vercel mode is
rejected. The adapter always uses 127.0.0.1:55418, dedicated roles and a
restricted child environment. It never consumes production Supabase or email
credentials. Never enter real personal data into this fixture.

1. Initialise a fresh disposable PostgreSQL cluster under the private evidence
   directory outside all checkouts. Start it bound to 127.0.0.1:55418 only.
2. With inherited PG variables cleared, create a new database matching the
   above pattern. Execute `LOCAL_MOVING_FIXTURE.sql` using an explicit
   127.0.0.1:55418 connection as the local bootstrap role.
3. Set `ZQ_MOVING_LOCAL_DB` to that database name (not a URI), then run
   `node db/moving-postgres-adapter.test.mjs` with Node 22.23.5. Stop the
   cluster when the rehearsal is finished.

Admission and its two mock-outbox jobs commit in the same transaction. The
same UUID plus normalized payload is a replay; the same UUID plus different
payload is a conflict. Distinct UUIDs remain legitimate even for identical
payloads. Validation and pricing are shared by native and enhanced requests;
browser-supplied totals are rejected. The moving schema is separate from
clearance. Only the fixture worker can record synthetic deliveries, atomically
and once per UUID + notification kind. No external send is attempted. This
does not implement a live provider worker, leasing across outside calls,
retention policy, production roles or exactly-once email.

The owner confirmed the sole future staff/contact inbox is
`admin@zqremovalsadelaide.com.au`. No recipient or provider is bound in this
fixture; all submitted email addresses must use the reserved `.test` suffix.
