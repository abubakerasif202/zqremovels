# Local booking allocation rehearsal

The initial SQL slice adapts HF's database exclusion pattern for both vehicles and crews. It is not connected to the app or production. Use a fresh synthetic database, a trusted migration role and PostgreSQL with `btree_gist`; no application role is granted access. A Supabase-specific grant and RLS review remains required on a version-matched test environment.

Held and confirmed allocations exclude overlapping half-open ranges. A due hold remains blocking until a privileged routine transitions it to expired; treating time as part of an index predicate would leave stale index rows. A future transactional server flow must expire relevant due holds, attempt the insert, and translate exclusion conflicts into unavailable results. Do not expose table mutations to browser roles. Expiry and confirmation are checked against database time. Holds need a separately reviewed expiry duration, idempotency binding, real resource foreign keys and scheduling policy before activation. Reschedule, ownership, completion, notification and payment flows are deliberately absent.

Run the SQL migration with `psql -X -v ON_ERROR_STOP=1 -f 001-booking-allocation.sql` and then run `booking-allocation.test.sql` as a trusted local owner on the same fresh disposable database. These tests apply only synthetic rows and roll back fixtures.

For the standard Windows rehearsal at 127.0.0.1:55416, use a fresh named database. Do not export any production database configuration; verify the local listener before running:

```powershell
Get-ChildItem Env: | Where-Object Name -Match '^PG' | ForEach-Object { Remove-Item -LiteralPath ("Env:"+$_.Name) }
$db = 'zq_booking_rehearsal_' + [guid]::NewGuid().ToString('N').Substring(0,12)
$local = @('-X','-w','-h','127.0.0.1','-p','55416','-U','zq_rehearsal','-v','ON_ERROR_STOP=1')
psql @local -d postgres -c "CREATE DATABASE $db"
psql @local -d $db -f 001-booking-allocation.sql -f booking-allocation.test.sql
node booking-concurrency.test.mjs $db
```

The concurrency test independently strips PG environment settings and only accepts a disposable database name. It checks the PostgreSQL lock graph before allowing the competing hold's TTL to elapse, rolls back the initial holder, and verifies neither transaction leaves an allocation. This specifically covers time spent waiting during exclusion-index evaluation, which a BEFORE INSERT check alone cannot cover.
