# Booking capability workflow (003) — local SQL only

Apply after 001 in a fresh disposable PostgreSQL instance on loopback. Do not run this against any hosted database. The migration grants nothing, exposes no HTTP route, and does not supply fleet data, pricing, customer identity or payment policy.

- A trusted caller supplies selected crew, vehicle and validated time window. Admission creates the allocation and a high-entropy capability together; only the SHA-256 digest is stored. Treat the returned capability as a secret bearer credential: do not put it in URLs, logs, analytics or email. Production requires authentication or reviewed short-lived operation-scoped credentials, onboarding policy and retention.
- Actions disclose state only, require the capability, and lock the allocation before checking expiry. Repeated confirmation/cancellation returns the current state and never revives a terminal allocation. The local cancellation example permits pre-start cancellation; it is not a public policy commitment.
- Exclusion constraints still arbitrate concurrent admissions. Acquisition clears only expired holds overlapping the requested crew/vehicle and slot; unrelated holds are not updated. A rejected acquisition rolls back any expiry cleanup from that acquisition. A later service should map exclusion violations to unavailable and use bounded transaction retries where appropriate.
- Forced RLS and revocations remain defaults. PostgreSQL tests use a disposable operator and an explicitly denied test role, not Supabase Auth. No role integration or booking/UI deployment is implied.

Run 001, 003 and 003-booking-workflow.test.sql using explicit loopback psql flags and ON_ERROR_STOP in a fresh fixture. Tests cover resource overlap, wrong capability rejection, repeated confirmation, cancelled and expired terminal behavior, replacement after expiry, and denied unprivileged access.

For the post-lock expiry regression, use a fresh disposable database named
zq_booking_rehearsal_<12 lowercase hex characters> on 127.0.0.1:55419, apply
001 and 003, then run node db/003-booking-workflow-concurrency.test.mjs <database>.
PostgreSQL must detect the confirmation contention through pg_blocking_pids;
the test then lets the TTL pass, releases the lock, and expects expired.
The fixture commits synthetic test rows; discard the database after rehearsal.
