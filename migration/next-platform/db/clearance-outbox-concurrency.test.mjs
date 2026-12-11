import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const database = process.argv[2];
assert.match(database ?? '', /^zq_clearance_rehearsal_[a-f0-9]{12}$/);
const endpoint = ['-X', '-w', '-h', '127.0.0.1', '-p', '55417', '-U', 'zq_rehearsal',
  '-d', database, '-v', 'ON_ERROR_STOP=1', '-qAt'];
const pgEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)));
const children = new Set();

function launch(name, sql) {
  const child = spawn('psql', endpoint, {
    env: { ...pgEnv, PGAPPNAME: name, PGOPTIONS: '-c statement_timeout=10000 -c lock_timeout=8000' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  children.add(child);
  let output = '', error = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  child.stderr.setEncoding('utf8').on('data', (chunk) => { error += chunk; });
  child.stdin.on('error', () => {});
  const result = once(child, 'close').then(([code]) => {
    children.delete(child);
    assert.equal(code, 0, error);
    return output.trim();
  });
  void result.catch(() => {});
  if (sql) child.stdin.end(sql);
  return {
    child, result,
    async expectLine(line) {
      for (let i = 0; i < 200; i++) {
        if (output.split(/\r?\n/).includes(line)) return;
        if (error || child.exitCode !== null) throw new Error(error || 'Local psql closed unexpectedly');
        await wait(25);
      }
      throw new Error('Local psql did not emit ' + line);
    },
  };
}

const id = randomUUID();
const submit = "select zq_clearance.admit('" + id + "',repeat('a',64),'{\"fixture\":true}');";
let owner;
try {
  owner = launch('zq_clearance_fixture_owner');
  owner.child.stdin.write("begin;\n" + submit + "\nselect 'owner_claimed';\n");
  await owner.expectLine('owner_claimed');
  const followerName = 'zq_clearance_fixture_' + randomUUID().replaceAll('-', '');
  const follower = launch(followerName, submit);
  owner.child.stdin.write("do $$ begin for i in 1..100 loop perform pg_stat_clear_snapshot(); if exists(" +
    "select 1 from pg_stat_activity where application_name = '" + followerName + "'" +
    " and pg_backend_pid() = any(pg_blocking_pids(pid))) then return; end if;" +
    " perform pg_sleep(0.035); end loop; raise exception 'follower did not block'; end $$;\n" +
    "select 'follower_blocked';\n");
  await owner.expectLine('follower_blocked');
  owner.child.stdin.end("commit;\n");
  assert.equal(await follower.result, 'duplicate');
  await owner.result;

  const check = "select count(*) from zq_clearance.enquiries where submission_id='" + id + "';"
    + "select count(*) from zq_clearance.outbox where submission_id='" + id + "';";
  assert.deepEqual((await launch('zq_clearance_fixture_counts', check).result).split(/\r?\n/), ['1', '2']);

  // Hold one job row lock in the first worker; a second worker must claim the
  // other notification instead of reopening the locked lease.
  const claim = 'select id from zq_clearance.claim_one();';
  owner = launch('zq_clearance_fixture_worker_one');
  owner.child.stdin.write("begin;\n" + claim + "\nselect 'job_claimed';\n");
  await owner.expectLine('job_claimed');
  const other = await launch('zq_clearance_fixture_worker_two', claim).result;
  assert.match(other, /^[1-9]\d*$/);
  owner.child.stdin.end("commit;\n");
  const own = (await owner.result).split(/\r?\n/)[0];
  assert.match(own, /^[1-9]\d*$/);
  assert.notEqual(other, own);
  console.log('PASS: concurrent admission replays once and workers claim separate jobs');
} finally {
  for (const child of children) if (child.exitCode === null) child.kill();
}
