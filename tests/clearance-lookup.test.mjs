import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import api from '../api/clearance-lookup.js';

const sha = value => createHash('sha256').update(value).digest('hex');
const QASIM = 'fixture-token-for-qasim-0123456789-abcdef';
const ABUBAKAR = 'fixture-token-for-abubakar-0123456789-abc';
const operators = `qasim-ali:${sha(QASIM)},abubakar-asif:${sha(ABUBAKAR)}`;
const reference = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const record = {
  status: 'sent', createdAt: Date.parse('2026-12-01T10:00:00Z'),
  notifications: [{ kind: 'staff', reference }, { kind: 'customer', reference, to: 'customer@example.test' }],
  lead: { submissionId: reference, consent: true, service: 'estate', propertySize: '2-bedrooms', suburb: 'Adelaide',
    name: 'Private Name', phone: '0400000000', email: 'customer@example.test', preferredContact: 'phone',
    requiredDate: '2026-12-20', notes: 'Private access notes' },
};

function setup(options = {}) {
  const logs = [];
  const asked = [];
  const handler = api.createHandler({
    operators, log: entry => logs.push(entry),
    lookup: async value => { asked.push(value); return value === reference ? record : null; }, ...options,
  });
  const call = async ({ method = 'POST', token, body = { reference }, type = 'application/json', authorization, readBody } = {}) => {
    const res = { headers: {}, status(code) { this.code = code; }, setHeader(key, value) { this.headers[key] = value; }, end(text) { this.body = JSON.parse(text); } };
    const headers = { 'content-type': type };
    if (token) headers.authorization = 'Bearer ' + token;
    if (authorization) headers.authorization = authorization;
    await handler({ method, headers, body }, res, readBody);
    return res;
  };
  return { call, logs, asked };
}

test('each operator retrieves the enquiry fields and notification status with their own token', async () => {
  const { call, logs } = setup();
  for (const token of [QASIM, ABUBAKAR]) {
    const response = await call({ token });
    assert.equal(response.code, 200);
    assert.deepEqual(response.body, { status: 'found', enquiry: {
      reference, notificationStatus: 'sent', receivedAt: '2026-12-01T10:00:00.000Z',
      name: 'Private Name', phone: '0400000000', email: 'customer@example.test', preferredContact: 'phone',
      suburb: 'Adelaide', service: 'estate', propertySize: '2-bedrooms', requiredDate: '2026-12-20', notes: 'Private access notes',
    } });
    assert.equal(response.headers['Cache-Control'], 'no-store');
    assert.equal(response.headers['X-Robots-Tag'], 'noindex, nofollow');
    assert.equal(Object.keys(response.headers).some(key => /access-control/i.test(key)), false);
  }
  assert.deepEqual(logs.map(entry => [entry.operator, entry.clearanceLookup]), [['qasim-ali', 'found'], ['abubakar-asif', 'found']]);
  assert.equal(logs[0].referenceHash, sha(reference).slice(0, 12));
  assert.doesNotMatch(JSON.stringify(logs), /Private|0400000000|customer@example|20eaa1b2-0c41/);
});

test('missing, wrong and hashed credentials are refused before any lookup', async () => {
  const { call, asked } = setup();
  for (const attempt of [{}, { token: 'wrong-token-0123456789-0123456789-xyz' }, { token: QASIM + 'x' },
    { token: sha(QASIM) }, { authorization: QASIM }, { method: 'GET' }]) {
    const response = await call(attempt);
    assert.equal(response.code, 401);
    assert.deepEqual(response.body, { status: 'unauthorized' });
  }
  assert.deepEqual(asked, []);
});

test('absent or malformed operator configuration fails closed', async () => {
  for (const value of [undefined, '', 'qasim-ali', 'qasim-ali:abc', `qasim-ali:${sha(QASIM)},broken`, `Bad Name:${sha(QASIM)}`]) {
    const { call, asked } = setup({ operators: value });
    assert.equal((await call({ token: QASIM })).code, 401);
    assert.deepEqual(asked, []);
  }
});

test('removing an operator revokes only that token', async () => {
  const { call } = setup({ operators: `abubakar-asif:${sha(ABUBAKAR)}` });
  assert.equal((await call({ token: QASIM })).code, 401);
  assert.equal((await call({ token: ABUBAKAR })).code, 200);
});

test('only a JSON POST naming one valid reference reaches the store', async () => {
  const { call, asked } = setup();
  assert.equal((await call({ token: QASIM, method: 'GET' })).code, 405);
  assert.equal((await call({ token: QASIM, type: 'text/plain' })).code, 415);
  for (const body of [{}, { reference: '*' }, { reference: [reference] }, { reference: reference + ':x' }, 'not json', null]) {
    assert.equal((await call({ token: QASIM, body })).code, 400);
  }
  assert.deepEqual(asked, []);
  const unknown = await call({ token: QASIM, body: { reference: '11111111-1111-4111-8111-111111111111' } });
  assert.deepEqual([unknown.code, unknown.body], [404, { status: 'not-found' }]);
});

test('a lazy body reader runs only after authorization and preserves malformed JSON responses', async () => {
  const { call, asked } = setup();
  let reads = 0;
  const readBody = async () => { reads += 1; return '{'; };
  assert.deepEqual((await call({ readBody })).body, { status: 'unauthorized' });
  assert.equal((await call({ token: QASIM, method: 'GET', readBody })).code, 405);
  assert.equal((await call({ token: QASIM, type: 'text/plain', readBody })).code, 415);
  assert.equal(reads, 0);
  const malformed = await call({ token: QASIM, readBody });
  assert.deepEqual([malformed.code, malformed.body], [400, { status: 'invalid' }]);
  const failed = await call({ token: QASIM, readBody: async () => { throw new Error('bounded reader refused'); } });
  assert.deepEqual([failed.code, failed.body], [400, { status: 'invalid' }]);
  assert.equal(reads, 1);
  assert.deepEqual(asked, []);
});

test('store failures and an unbound endpoint reveal no detail', async () => {
  const failing = setup({ lookup: async () => { throw new Error('private provider detail'); } });
  const response = await failing.call({ token: QASIM });
  assert.deepEqual([response.code, response.body], [503, { status: 'unavailable' }]);
  assert.doesNotMatch(JSON.stringify(failing.logs), /private provider detail/);
  const unbound = setup({ lookup: undefined });
  assert.equal((await unbound.call({ token: QASIM })).code, 503);
});

test('outside Vercel production the deployed endpoint refuses even a configured token', async () => {
  const before = process.env.ZQ_CLEARANCE_OPERATORS;
  process.env.ZQ_CLEARANCE_OPERATORS = operators;
  try {
    const res = { headers: {}, status(code) { this.code = code; }, setHeader() {}, end() {} };
    await api({ method: 'POST', headers: { authorization: 'Bearer ' + QASIM, 'content-type': 'application/json' }, body: { reference } }, res);
    assert.equal(res.code, 401);
  } finally {
    if (before === undefined) delete process.env.ZQ_CLEARANCE_OPERATORS;
    else process.env.ZQ_CLEARANCE_OPERATORS = before;
  }
});

test('issuing a token prints only its hash entry and keeps the token outside the repository', () => {
  const script = fileURLToPath(new URL('../scripts/create-clearance-operator.mjs', import.meta.url));
  const directory = mkdtempSync(path.join(tmpdir(), 'zq-operator-'));
  try {
    const run = spawnSync(process.execPath, [script, 'qasim-ali', directory], { encoding: 'utf8' });
    assert.equal(run.status, 0);
    const [file] = readdirSync(directory);
    const token = readFileSync(path.join(directory, file), 'utf8').trim();
    assert.ok(token.length >= 40);
    assert.ok(!run.stdout.includes(token));
    assert.ok(run.stdout.includes('qasim-ali:' + sha(token)));
    assert.notEqual(spawnSync(process.execPath, [script, 'qasim-ali', directory]).status, 0);
    const inside = fileURLToPath(new URL('../', import.meta.url));
    assert.notEqual(spawnSync(process.execPath, [script, 'qasim-ali', inside]).status, 0);
    const dotted = path.join(inside, '..operator-fixture');
    const linked = path.join(directory, 'link-into-repository');
    mkdirSync(dotted);
    try {
      symlinkSync(dotted, linked, 'junction');
      const attempts = [dotted, linked];
      if (process.platform === 'win32') {
        attempts.push('\\\\?\\' + dotted, '\\\\localhost\\' + dotted.replace(':', '$'));
      }
      for (const attempt of attempts) {
        assert.notEqual(spawnSync(process.execPath, [script, 'abubakar-asif', attempt]).status, 0, attempt);
        assert.deepEqual(readdirSync(dotted), [], attempt);
      }
    } finally {
      rmSync(linked, { recursive: true, force: true });
      rmSync(dotted, { recursive: true, force: true });
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('the operator command calls the non-redirecting HTTPS path and refuses redirects', () => {
  const script = readFileSync(new URL('../scripts/zq-clearance-lookup.ps1', import.meta.url), 'utf8');
  assert.match(script, /https:\/\/zqremovalsadelaide\.com\.au\/api\/clearance-lookup\//);
  assert.match(script, /-MaximumRedirection 0/);
  assert.match(script, /Export-Clixml/);
  assert.doesNotMatch(script, /UPSTASH|ZQ_CLEARANCE_REDIS|Out-File|Set-Content|Add-Content/);
});

test('refused credentials leave an audit entry with no token or reference', async () => {
  const { call, logs } = setup();
  await call({ token: 'revoked-token-0123456789-0123456789-abc' });
  await call({});
  assert.deepEqual(logs, [{ clearanceLookup: 'unauthorized' }]);
});
