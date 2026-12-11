import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const db = process.argv[2];
assert.match(db ?? '', /^zq_booking_rehearsal_[a-f0-9]{12}$/);
const endpoint = ['-X', '-w', '-h', '127.0.0.1', '-p', '55416', '-U', 'zq_rehearsal', '-d', db, '-v', 'ON_ERROR_STOP=1'];
const pgEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)));
const vehicle = randomUUID();
const crew = randomUUID();
const clientName = 'zq_booking_contender_' + randomUUID().replaceAll('-', '');
function launch(args, applicationName) {
  const child = spawn('psql', [...endpoint, ...args], {
    env: { ...pgEnv, PGAPPNAME: applicationName }, stdio: ['pipe', 'pipe', 'pipe'],
  });
  let output = '', error = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  child.stderr.setEncoding('utf8').on('data', (chunk) => { error += chunk; });
  const whenClosed = once(child, 'close').then(([code]) => ({ code, output, error }));
  // Drain spawn errors even if cleanup happens before this promise is awaited.
  void whenClosed.catch(() => {});
  child.stdin.on('error', () => {});
  return { child, whenClosed, output: () => output, error: () => error };
}
const owner = launch(['-qAt'], 'zq_booking_owner');
let contender;
async function expectOwnerLine(line) {
  for (let i = 0; i < 100; i++) {
    if (owner.output().split(/\r?\n/).includes(line)) return;
    if (owner.error()) throw new Error(owner.error());
    await wait(50);
  }
  throw new Error('owner did not emit ' + line);
}
const columns = '(vehicle_id, crew_id, starts_at, ends_at, expires_at)';
function insert(crewId, ttl) {
  return "insert into zq_booking.allocations " + columns +
    " values ('" + vehicle + "', '" + crewId + "', date_trunc('day', now()) + interval '2 days'," +
    " date_trunc('day', now()) + interval '2 days 1 hour', clock_timestamp() + interval '" + ttl + "');";
}

try {
  owner.child.stdin.write("begin;\n" + insert(crew, '1 hour') + "\nselect 'owner_locked';\n");
  await expectOwnerLine('owner_locked');
  contender = launch(['-c', insert(randomUUID(), '3 seconds')], clientName);
  // Hold A open until PostgreSQL itself confirms B is blocked by A.
  owner.child.stdin.write("do $$ begin for i in 1..100 loop perform pg_stat_clear_snapshot(); if exists(" +
    "select 1 from pg_stat_activity where application_name = '" + clientName + "'" +
    " and pg_backend_pid() = any(pg_blocking_pids(pid))) then return; end if;" +
    " perform pg_sleep(0.03); end loop; raise exception 'contender was not blocked by owner'; end $$;\n" +
    "select 'contender_blocked';\n");
  await expectOwnerLine('contender_blocked');
  // B's expiry was computed before its wait; let that TTL pass, then release A.
  owner.child.stdin.end("select pg_sleep(3.2);\nrollback;\n");
  const [ownerResult, contenderResult] = await Promise.all([owner.whenClosed, contender.whenClosed]);
  assert.equal(ownerResult.code, 0, ownerResult.error);
  assert.notEqual(contenderResult.code, 0);
  assert.match(contenderResult.error, /allocation hold expired during insertion/);
  const verify = await launch(['-qAt', '-c', "select count(*) from zq_booking.allocations where vehicle_id = '" + vehicle + "'"], 'zq_booking_verify').whenClosed;
  assert.equal(verify.code, 0, verify.error);
  assert.equal(verify.output.trim(), '0');
  console.log('PASS: a blocked competing hold cannot be inserted after its TTL passes');
} finally {
  if (owner.child.exitCode === null) owner.child.kill();
  if (contender?.child.exitCode === null) contender.child.kill();
}
