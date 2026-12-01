import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import api from '../api/clearance-outbox.js';
import { runOutbox } from '../lib/clearance/outbox.server.mjs';
import { clearanceProviderSettings, createClearanceProvider } from '../lib/clearance/provider.server.mjs';

const env = {
  ZQ_CLEARANCE_REDIS_URL: 'https://clearance.upstash.io',
  ZQ_CLEARANCE_REDIS_TOKEN: 'fixture-redis',
  ZQ_CLEARANCE_MAIL_KEY: 'fixture-mail',
  ZQ_CLEARANCE_MAIL_FROM: 'Clearance <clearance@example.test>',
  ZQ_CLEARANCE_STAFF_TO: 'staff@example.test',
  ZQ_CLEARANCE_RETENTION_DAYS: '30',
};
const reference = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const lead = { submissionId: reference, email: 'customer@example.test', notes: 'synthetic enquiry' };
const MAIL = 'https://api.resend.com/emails';
const HEARTBEAT = 'https://heartbeat.example.test/ping/abc';
const record = (ageMs = 0) => JSON.stringify({ lead, createdAt: Date.now() - ageMs, notifications: [
  { kind: 'staff', reference }, { kind: 'customer', reference, to: lead.email },
] });

/** A minimal in-memory stand-in for the Redis, Resend and heartbeat endpoints. */
function world({ jobs = [], lockHeld = false, redisDown = false, mailDown = () => false, backlog = 0 } = {}) {
  const state = { mail: [], pings: [], commands: [], settled: [], lock: lockHeld ? 'other-run' : null };
  state.fetch = async (url, init = {}) => {
    if (url.startsWith(HEARTBEAT)) {
      state.pings.push(url);
      return new Response('OK');
    }
    const body = JSON.parse(init.body);
    if (url === MAIL) {
      const message = { key: init.headers['Idempotency-Key'], ...body };
      if (mailDown(message)) return new Response(null, { status: 503 });
      state.mail.push(message);
      return Response.json({ id: 'provider-receipt' });
    }
    if (redisDown) return new Response(null, { status: 500 });
    state.commands.push(body);
    if (body[0] === 'SET') {
      if (state.lock) return Response.json({ result: null });
      state.lock = body[2];
      return Response.json({ result: 'OK' });
    }
    if (body[0] === 'ZCOUNT') return Response.json({ result: backlog });
    const script = body[1];
    if (script.includes('ZRANGEBYSCORE')) return Response.json({ result: jobs.shift() || [] });
    if (script.includes("'DEL'")) {
      if (state.lock === body.at(-1)) state.lock = null;
      return Response.json({ result: 1 });
    }
    state.settled.push(body.at(-1));
    return Response.json({ result: 1 });
  };
  state.run = (options = {}) => runOutbox({
    provider: createClearanceProvider(clearanceProviderSettings(env), state.fetch),
    heartbeatUrl: HEARTBEAT, fetchImpl: state.fetch, ...options,
  });
  return state;
}

test('an idle run takes the lock, claims once, releases it, pings the heartbeat and sends no mail', async () => {
  const state = world();
  const result = await state.run();
  assert.equal(result.status, 'healthy');
  assert.equal(state.commands.length, 3);
  assert.deepEqual(state.commands[0].slice(0, 2), ['SET', 'zq:clearance:outbox:lock']);
  assert.deepEqual(state.commands[0].slice(3), ['NX', 'PX', '90000']);
  assert.equal(state.lock, null);
  assert.deepEqual(state.pings, [HEARTBEAT]);
  assert.deepEqual(state.mail, []);
});

test('a run that cannot get the lock claims nothing, sends nothing and does not report healthy', async () => {
  const state = world({ lockHeld: true, jobs: [[reference, '1001', record()]] });
  assert.equal((await state.run()).status, 'skipped');
  assert.equal(state.commands.length, 1);
  assert.equal(state.lock, 'other-run');
  assert.deepEqual(state.mail, []);
  assert.deepEqual(state.pings, []);
});

test('the run stops claiming when the remaining budget cannot cover another job', async () => {
  const state = world({ jobs: [[reference, '1001', record()]], backlog: 3 });
  const result = await state.run({ budgetMs: 1_000 });
  assert.equal(state.commands.filter(command => command[1].includes?.('ZRANGEBYSCORE')).length, 0);
  assert.equal(result.status, 'attention');
  assert.deepEqual(state.mail.map(message => message.key.split(':')[1]), ['stalled-queue']);
});

test('Redis failure fails the run, signals the heartbeat and alerts once per hour without enquiry data', async () => {
  const state = world({ redisDown: true });
  const now = () => Date.parse('2026-12-01T09:15:00Z');
  assert.equal((await state.run({ now })).status, 'failed');
  assert.equal((await state.run({ now })).status, 'failed');
  assert.deepEqual(state.pings, [HEARTBEAT + '/fail', HEARTBEAT + '/fail']);
  assert.equal(state.mail.length, 2);
  assert.deepEqual(state.mail[0], state.mail[1]);
  assert.equal(state.mail[0].key, 'clearance-alert:worker-failed:2026-12-01T09');
  assert.deepEqual(state.mail[0].to, ['staff@example.test']);
  assert.doesNotMatch(JSON.stringify(state.mail[0]), /customer@example|synthetic enquiry|fixture-/);
});

test('a fresh transient provider failure retries quietly', async () => {
  const state = world({ jobs: [[reference, '1001', record()]], mailDown: message => message.key.startsWith(reference) });
  const result = await state.run();
  assert.equal(result.counts.retrying, 1);
  assert.equal(result.status, 'healthy');
  assert.deepEqual(state.settled, ['retrying']);
  assert.deepEqual(state.mail, []);
});

test('a delivery still failing after ten minutes raises an alert and a failed heartbeat', async () => {
  const state = world({ jobs: [[reference, '1001', record(11 * 60_000)]], mailDown: message => message.key.startsWith(reference) });
  const result = await state.run();
  assert.equal(result.status, 'attention');
  assert.deepEqual(state.mail.map(message => message.key.split(':')[1]), ['delivery-delayed']);
  assert.doesNotMatch(JSON.stringify(state.mail), /customer@example|synthetic enquiry/);
  assert.deepEqual(state.pings, [HEARTBEAT + '/fail']);
});

test('a terminal manual-review job alerts staff with its opaque reference only', async () => {
  const state = world({ jobs: [[reference, '1001', record(24 * 60 * 60_000)]] });
  const result = await state.run();
  assert.equal(result.status, 'attention');
  assert.equal(state.mail.length, 1);
  assert.match(state.mail[0].key, /^clearance-alert:manual-review:/);
  assert.ok(state.mail[0].text.includes(reference));
  assert.doesNotMatch(JSON.stringify(state.mail[0]), /customer@example|synthetic enquiry/);
});

test('recovering an expired claim is counted and alerted while the job still delivers', async () => {
  const state = world({ jobs: [[reference, '1001', record(), '1']] });
  const result = await state.run();
  assert.equal(result.counts.sent, 1);
  assert.equal(result.counts.expiredClaims, 1);
  assert.deepEqual(state.mail.map(message => message.key.split(':')[1]), ['staff', 'customer', 'expired-claim']);
});

const SECRET = 'fixture-cron-secret-0123456789';
function invoke(handler, { method = 'GET', authorization } = {}) {
  const res = { headers: {}, status(code) { this.code = code; }, setHeader(key, value) { this.headers[key] = value; }, end(body) { this.body = JSON.parse(body); } };
  return handler({ method, headers: authorization ? { authorization } : {} }, res).then(() => res);
}

test('the scheduler endpoint fails closed and runs only for the exact bearer secret', async () => {
  let runs = 0;
  const run = async () => { runs += 1; return { status: 'healthy', counts: { sent: 1, reviewReferences: [reference] } }; };
  const handler = api.createHandler({ secret: SECRET, run });
  for (const authorization of [undefined, 'Bearer wrong', 'Bearer ' + SECRET + 'x', SECRET]) {
    assert.equal((await invoke(handler, { authorization })).code, 401);
  }
  for (const secret of [undefined, '', 'short']) {
    assert.equal((await invoke(api.createHandler({ secret, run }), { authorization: 'Bearer ' + secret })).code, 401);
  }
  assert.equal((await invoke(handler, { method: 'POST', authorization: 'Bearer ' + SECRET })).code, 405);
  assert.equal(runs, 0);
  const ok = await invoke(handler, { authorization: 'Bearer ' + SECRET });
  assert.equal(ok.code, 200);
  assert.equal(ok.headers['Cache-Control'], 'no-store');
  assert.deepEqual(ok.body, { status: 'healthy' });
  assert.equal(runs, 1);
});

test('failed, throwing and unbound runs return an error status without details', async () => {
  const authorization = 'Bearer ' + SECRET;
  for (const [run, code, status] of [
    [async () => ({ status: 'failed' }), 500, 'failed'],
    [async () => { throw new Error('private provider detail'); }, 500, 'failed'],
    [undefined, 503, 'inactive'],
  ]) {
    const response = await invoke(api.createHandler({ secret: SECRET, run }), { authorization });
    assert.equal(response.code, code);
    assert.deepEqual(response.body, { status });
  }
});

test('the deployed endpoint stays inactive until reviewed delivery evidence is recorded', async () => {
  const before = { ...process.env };
  Object.assign(process.env, env, { VERCEL: '1', VERCEL_ENV: 'production', CRON_SECRET: SECRET });
  try {
    const response = await invoke(api, { authorization: 'Bearer ' + SECRET });
    assert.equal(response.code, 503);
    assert.deepEqual(response.body, { status: 'inactive' });
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  }
});

test('Vercel runs the worker every minute on the non-redirecting path within a bounded duration', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(config.crons, [{ path: '/api/clearance-outbox/', schedule: '* * * * *' }]);
  assert.deepEqual(config.functions['api/clearance-outbox.js'], { maxDuration: 60 });
});
