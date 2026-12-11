import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const database = process.argv[2];
assert.match(database ?? '', /^zq_booking_rehearsal_[a-f0-9]{12}$/);
const pgEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)));
const args = ['-X', '-w', '-h', '127.0.0.1', '-p', '55419', '-U', 'zq_rehearsal', '-d', database, '-v', 'ON_ERROR_STOP=1', '-qAt'];
const contenderName = 'zq_confirm_' + randomUUID().replaceAll('-', '');

function session(name, extra = []) {
  const child = spawn('psql', [...args, ...extra], {
    env: { ...pgEnv, PGAPPNAME: name, PGCONNECT_TIMEOUT: '2', PGOPTIONS: '-c statement_timeout=12000' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let output = '', error = '';
  child.stdout.setEncoding('utf8').on('data', (data) => { output += data; });
  child.stderr.setEncoding('utf8').on('data', (data) => { error += data; });
  child.stdin.on('error', () => {});
  const closed = once(child, 'close').then(([code]) => ({ code, output, error }));
  void closed.catch(() => {});
  return { child, closed, output: () => output, error: () => error };
}

async function line(owner, predicate) {
  for (let i = 0; i < 100; i++) {
    const found = owner.output().split(/\r?\n/).find(predicate);
    if (found) return found;
    if (owner.error()) throw new Error(owner.error());
    await wait(25);
  }
  throw new Error('locking session did not reach the expected checkpoint');
}

const owner = session('zq_hold_owner');
let contender;
try {
  owner.child.stdin.write("select zq_booking.new_hold(gen_random_uuid(),gen_random_uuid(),clock_timestamp()+interval '1 hour',clock_timestamp()+interval '2 hours',clock_timestamp()+interval '5 seconds');\n");
  const token = await line(owner, (value) => /^[0-9a-f]{64}$/.test(value));
  owner.child.stdin.write("begin;\nselect a.id from zq_booking.allocations a join zq_booking.access_capabilities c on c.allocation_id=a.id where c.token_digest=sha256(convert_to('" + token + "','UTF8')) for update of a;\nselect 'owner_locked';\n");
  await line(owner, (value) => value === 'owner_locked');
  contender = session(contenderName);
  contender.child.stdin.end("select zq_booking.hold_action('" + token + "','confirm');\n");
  owner.child.stdin.write("do $$ begin for i in 1..60 loop perform pg_stat_clear_snapshot(); if exists (select 1 from pg_stat_activity where application_name='" + contenderName + "' and pg_backend_pid()=any(pg_blocking_pids(pid))) then return; end if; perform pg_sleep(.03); end loop; raise exception 'contender did not block'; end $$;\nselect 'contender_blocked';\n");
  await line(owner, (value) => value === 'contender_blocked');
  owner.child.stdin.end("select pg_sleep(5.1);\nrollback;\n");
  const [lock, action] = await Promise.all([owner.closed, contender.closed]);
  assert.equal(lock.code, 0, lock.error);
  assert.equal(action.code, 0, action.error);
  assert.equal(action.output.trim(), 'expired');
  console.log('PASS: confirmation blocked by a row lock rechecks expiry after release');
} finally {
  if (owner.child.exitCode === null) owner.child.kill();
  if (contender?.child.exitCode === null) contender.child.kill();
}
