import { test } from 'node:test';
import assert from 'node:assert/strict';
import api from '../api/clearance-enquiry.js';

const origin = 'https://zqremovalsadelaide.com.au';
const submissionId = '20eaa1b2-0c41-4d38-8765-567536cd6b50';
const fixture = {
  submissionId, consent: true, service: 'estate', propertyType: 'house',
  suburb: 'Adelaide', postcode: '5000', name: 'Test Customer',
  preferredContact: 'email', email: 'Test.Customer@example.com',
  requiredDate: '2028-02-29', items: ['furniture', 'appliances'],
};

async function invoke(handler, body = fixture, overrides = {}) {
  const headers = {};
  const res = {
    status(code) { this.code = code; },
    setHeader(name, value) { headers[name] = value; },
    end(json) { this.body = JSON.parse(json); },
  };
  await handler({ method: 'POST', body, headers: {
    origin, 'content-type': 'application/json',
  }, ...overrides }, res);
  return { status: res.code, body: res.body, headers };
}

test('deployed endpoint is disabled before reading or echoing submitted data', async () => {
  assert.deepEqual((await invoke(api, undefined, { method: 'GET' })).body, { status: 'unavailable' });
  const req = { get body() { throw new Error('should not read disabled intake'); } };
  const res = { status(code) { this.code = code; }, setHeader() {}, end(json) { this.body = JSON.parse(json); } };
  await api(Object.assign(Object.create(req), { method: 'POST' }), res);
  assert.equal(res.code, 503);
  assert.deepEqual(res.body, { status: 'unavailable' });
});

test('acceptance requires a durable result with the matching id, no customer data in response', async () => {
  const calls = [];
  const handler = api.createHandler({ origin, admit: async lead => {
    calls.push(lead);
    return { status: 'accepted', submissionId: lead.submissionId };
  } });
  assert.equal((await invoke(handler, undefined, { method: 'GET' })).body.status, 'ready');
  const reply = await invoke(handler);
  assert.equal(reply.status, 201);
  assert.equal(reply.headers['Cache-Control'], 'no-store');
  assert.deepEqual(reply.body, { status: 'accepted', submissionId });
  assert.equal(calls[0].email, 'Test.Customer@example.com');
  const wrongId = api.createHandler({ origin, admit: async () => ({ status: 'accepted', submissionId: 'wrong' }) });
  assert.deepEqual((await invoke(wrongId)).body, { status: 'pending', submissionId });
});

test('rejects cross-origin, non-JSON, oversize, invalid values, and unexpected attachments before admission', async () => {
  const handler = api.createHandler({ origin, admit() { assert.fail('invalid data reached admission'); } });
  for (const [body, expected] of [
    [{ ...fixture, requiredDate: '2027-02-29' }, 400],
    [{ ...fixture, postcode: '500' }, 400],
    [{ ...fixture, consent: false }, 400],
    [{ ...fixture, phone: '---' }, 400],
    [{ ...fixture, preferredContact: 'phone' }, 400],
    [{ ...fixture, items: ['furniture', 'furniture'] }, 400],
    [{ ...fixture, photoUrls: ['https://example.com/photo.jpg'] }, 400],
    [{ ...fixture, notes: 'x'.repeat(17000) }, 413],
  ]) assert.equal((await invoke(handler, body)).status, expected);
  assert.equal((await invoke(handler, fixture, { headers: { origin: 'https://example.com', 'content-type': 'application/json' } })).status, 403);
  assert.equal((await invoke(handler, fixture, { headers: { origin, 'content-type': 'multipart/form-data' } })).status, 415);
  assert.equal((await invoke(handler, fixture, { method: 'PUT' })).headers.Allow, 'GET, POST');
});

test('provider states map to safe retry and replay responses without leaking details', async () => {
  for (const [status, http, retry] of [['duplicate', 200], ['conflict', 409], ['limited', 429, '60'], ['pending', 503, '60']]) {
    const handler = api.createHandler({ origin, admit: async () => ({ status, submissionId, retryAfter: 60, secret: 'private' }) });
    const reply = await invoke(handler);
    assert.equal(reply.status, http);
    assert.equal(reply.headers['Retry-After'], retry);
    assert.deepEqual(reply.body, ['duplicate', 'pending'].includes(status) ? { status, submissionId } : { status });
  }
  const failure = api.createHandler({ origin, admit: async () => { throw new Error('provider secret'); } });
  assert.deepEqual((await invoke(failure)).body, { status: 'pending', submissionId });
});

test('bounds a stalled adapter without executing provider cancellation callbacks', { timeout: 1_000 }, async () => {
  let admissionOptions;
  const startedAt = Date.now();
  let writes = 0;
  const handler = api.createHandler({
    origin, admissionTimeoutMs: 25,
    admit(lead, options) {
      assert.equal(lead.submissionId, submissionId);
      admissionOptions = options;
      options.signal?.addEventListener('abort', () => {
        throw new Error('provider cancellation escaped the admission promise');
      });
      return new Promise(() => {});
    },
  });
  const res = {
    status(code) { this.code = code; },
    setHeader(name, value) { (this.headers ??= {})[name] = value; },
    end(json) { writes++; this.body = JSON.parse(json); },
  };
  await handler({ method: 'POST', body: fixture, headers: {
    origin, 'content-type': 'application/json',
  } }, res);
  assert.deepEqual(Object.keys(admissionOptions), ['deadlineAtMs']);
  assert.ok(Number.isInteger(admissionOptions.deadlineAtMs));
  assert.ok(admissionOptions.deadlineAtMs >= startedAt + 25);
  assert.equal(writes, 1);
  assert.equal(res.code, 503);
  assert.equal(res.headers['Retry-After'], '5');
  assert.deepEqual(res.body, { status: 'pending', submissionId });
});

test('replays the same normalized intent across handler instances even if admission completes after timeout', { timeout: 1_000 }, async () => {
  // Simulate two provider clients sharing one store. The non-yielding claim
  // represents the production adapter's required atomic lead and outbox write.
  const records = new Map();
  function atomicAdmit(lead) {
    const { submissionId } = lead;
    const normalized = JSON.stringify(lead);
    const record = records.get(submissionId);
    if (record) return { status: record.normalized === normalized ? 'duplicate' : 'conflict', submissionId };
    records.set(submissionId, { normalized, outbox: ['staff', 'customer'] });
    return { status: 'accepted', submissionId };
  }
  const { promise: release, resolve } = Promise.withResolvers();
  let firstAttempt;
  const first = api.createHandler({
    origin, admissionTimeoutMs: 25,
    admit(lead) {
      firstAttempt = release.then(() => atomicAdmit(lead));
      return firstAttempt;
    },
  });
  const replay = api.createHandler({ origin, admit: atomicAdmit });

  const pending = await invoke(first);
  assert.deepEqual(pending.body, { status: 'pending', submissionId });
  assert.equal(records.size, 0);

  resolve();
  assert.deepEqual(await firstAttempt, { status: 'accepted', submissionId });
  const duplicate = await invoke(replay, { ...fixture, items: [...fixture.items].reverse(), name: ' Test Customer ' });
  assert.equal(duplicate.status, 200);
  assert.deepEqual(duplicate.body, { status: 'duplicate', submissionId });
  assert.equal((await invoke(replay, { ...fixture, notes: 'new intent' })).status, 409);
  assert.equal(records.size, 1);
  assert.deepEqual(records.get(submissionId).outbox, ['staff', 'customer']);
});

test('a provider rejection after expiry stays pending without leaking provider details', { timeout: 1_000 }, async () => {
  const { promise: cleanup, reject } = Promise.withResolvers();
  const handler = api.createHandler({
    origin, admissionTimeoutMs: 25, admit: () => cleanup,
  });
  const reply = await invoke(handler);
  assert.equal(reply.status, 503);
  assert.equal(reply.headers['Retry-After'], '5');
  assert.deepEqual(reply.body, { status: 'pending', submissionId });

  reject(new Error('private late provider failure'));
  await new Promise(resolve => setImmediate(resolve));
});

test('admission preserves a supported referrer role without accepting unapproved referral fields', async () => {
  const admitted = [];
  const handler = api.createHandler({ origin, admit: async lead => {
    admitted.push(lead);
    return { status: 'accepted', submissionId: lead.submissionId };
  } });
  assert.equal((await invoke(handler, { ...fixture, partnerRole: 'estate-solicitor' })).status, 201);
  assert.equal(admitted[0].partnerRole, 'estate-solicitor');
  assert.equal((await invoke(handler, { ...fixture, partnerRole: 'unknown-role' })).status, 400);
  assert.equal((await invoke(handler, { ...fixture, partnerRole: 'executor', clientEmail: 'private@example.test' })).status, 400);
  assert.equal(admitted.length, 1);
});

test('accepts the compact assessment brief and requires its phone, email and description', async () => {
  const compact = {
    submissionId, consent: true, name: 'Example Customer', phone: '0400000000',
    email: 'customer@example.test', suburb: 'Adelaide', service: 'estate',
    propertySize: '2-bedrooms', notes: 'Clear furniture after keepsakes have been removed.',
  };
  const calls = [];
  const handler = api.createHandler({ origin, admit: async lead => {
    calls.push(lead);
    return { status: 'accepted', submissionId };
  } });
  assert.equal((await invoke(handler, compact)).status, 201);
  assert.equal(calls[0].propertySize, '2-bedrooms');
  for (const field of ['phone', 'email', 'notes']) {
    const reply = await invoke(handler, { ...compact, [field]: undefined });
    assert.equal(reply.status, 400, field);
    assert.equal(reply.body.field, field);
  }
  const additionalServices = ['commercial', 'rental', 'rubbish', 'pre-sale'];
  for (const service of additionalServices) {
    assert.equal((await invoke(handler, { ...compact, service })).status, 201, service);
  }
  for (const service of ['', 'hazardous-waste', ['estate'], '__proto__']) {
    const reply = await invoke(handler, { ...compact, service });
    assert.equal(reply.status, 400);
    assert.equal(reply.body.field, 'service');
  }
  assert.deepEqual(calls.map(lead => lead.service), ['estate', ...additionalServices]);
});
