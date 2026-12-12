import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createLocalClearanceDatabase } from '../lib/clearance-postgres-local.mjs';

const database = process.env.ZQ_CLEARANCE_LOCAL_DB;
assert.match(database ?? '', /^zq_clearance_rehearsal_[a-f0-9]{12}$/);
const adapter = createLocalClearanceDatabase();
assert.ok(adapter);
const sql = (command, role = 'zq_rehearsal') => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)));
  return spawnSync('psql', ['-X', '-w', '-h', '127.0.0.1', '-p', '55417', '-d', database, '-U', role,
    '-v', 'ON_ERROR_STOP=1', '-qAt'], {
    env: { ...env, PGCONNECT_TIMEOUT: '2', PGOPTIONS: '-c statement_timeout=2500' },
    encoding: 'utf8', input: command + '\n', timeout: 4000,
  });
};
const read = (command) => {
  const result = sql(command);
  assert.equal(result.status, 0);
  return result.stdout.trim();
};
assert.equal(read('select count(*) from zq_clearance.enquiries'), '0', 'Run against a fresh fixture database.');
assert.notEqual(sql('select payload from zq_clearance.enquiries', 'zq_fixture_intake').status, 0);
assert.notEqual(sql('select * from zq_fixture.claim()', 'zq_fixture_intake').status, 0);
assert.notEqual(sql('select payload from zq_clearance.enquiries', 'zq_fixture_worker').status, 0);
assert.equal(createLocalClearanceDatabase({ ZQ_CLEARANCE_LOCAL_DB: database, VERCEL: '1' }), null);
assert.equal(createLocalClearanceDatabase({ ZQ_CLEARANCE_LOCAL_DB: 'postgres://not-for-use' }), null);

const submissionId = randomUUID();
const lead = { submissionId, consent: true, email: 'fixture@example.test', name: "O'Neil — fixture" };
const results = await Promise.all([adapter.admit({ submissionId, lead }), adapter.admit({ submissionId, lead })]);
assert.deepEqual(results.map(({ status }) => status).sort(), ['accepted', 'duplicate']);
assert.equal(await adapter.hasAccepted(submissionId), true);
assert.equal(await adapter.hasAccepted(randomUUID()), false);
assert.equal((await adapter.admit({ submissionId, lead: { ...lead, name: 'Different fixture' } })).status, 'conflict');
assert.equal(read('select count(*) from zq_clearance.enquiries'), '1');
assert.equal(read('select count(*) from zq_clearance.outbox'), '2');

const failure = await adapter.drainOneMock({ fail: true });
assert.equal(failure.status, 'retry');
assert.equal(read('select count(*) from zq_fixture.mock_receipts'), '0');
assert.equal(read("select count(*) from zq_clearance.outbox where available_at > clock_timestamp()"), '1');
const other = await adapter.drainOneMock();
assert.equal(other.status, 'delivered');
assert.notEqual(other.id, failure.id);
assert.equal((await adapter.drainOneMock()).status, 'idle');

read("update zq_clearance.outbox set available_at = clock_timestamp() where status = 'pending'");
const retried = await adapter.drainOneMock();
assert.equal(retried.status, 'delivered');
assert.equal(retried.idempotencyKey, failure.idempotencyKey);
assert.equal(retried.attempts, 2);
assert.equal((await adapter.drainOneMock()).status, 'idle');
assert.equal(read('select count(*) from zq_fixture.mock_receipts'), '2');
const distinct = await Promise.all(Array.from({ length: 2 }, () => {
  const id = randomUUID();
  return adapter.admit({ submissionId: id, lead: { ...lead, submissionId: id } });
}));
assert.deepEqual(distinct.map(({ status }) => status), ['accepted', 'accepted']);
assert.equal(read('select count(*) from zq_clearance.outbox'), '6');

const claim = sql("select id || '|' || token::text from zq_fixture.claim()", 'zq_fixture_worker');
assert.equal(claim.status, 0);
const [claimedId, oldToken] = claim.stdout.trim().split('|');
assert.match(claimedId ?? '', /^[1-9]\d*$/);
assert.match(oldToken ?? '', /^[a-f0-9-]{36}$/);
read("update zq_clearance.outbox set lease_until = clock_timestamp() - interval '1 second' where id = " + claimedId);
const stale = sql("select zq_fixture.complete(" + claimedId + ",'" + oldToken + "'::uuid,true)", 'zq_fixture_worker');
assert.equal(stale.status, 0);
assert.equal(stale.stdout.trim(), 'f');
assert.equal(read('select count(*) from zq_fixture.mock_receipts'), '2');
const reclaimed = await adapter.drainOneMock();
assert.equal(reclaimed.id, claimedId);
assert.equal(reclaimed.attempts, 2);
assert.equal(reclaimed.status, 'delivered');
assert.equal(read('select count(*) from zq_fixture.mock_receipts'), '3');
console.log('Isolated adapter: concurrent submissions, replay, conflict, role separation, retry, fencing and mock receipts verified.');
