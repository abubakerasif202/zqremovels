import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalClearanceIntake } from '../lib/clearance-intake-local.mjs';

const submissionId = '12345678-1234-4234-8234-123456789abc';
const lead = {
  submissionId, consent: true, service: 'full', propertySize: '2-bedrooms',
  suburb: 'Adelaide', name: 'Synthetic Fixture', phone: '0400 000 000',
  email: 'clearance@example.test', notes: 'Synthetic fixture only.', items: ['furniture', 'heavy'],
};

async function send(fixture, body = lead, overrides = {}) {
  let code;
  let result;
  const headers = new Map();
  await fixture.handle({
    method: 'POST',
    headers: { origin: 'http://127.0.0.1:4616', 'content-type': 'application/json' },
    body,
    ...overrides,
  }, {
    status(value) { code = value; },
    setHeader(name, value) { headers.set(name, value); },
    end(text) { result = JSON.parse(text); },
  });
  return { code, result, headers };
}

test('compact validation rejects missing consent, legacy shape and unknown fields without admission', async () => {
  const fixture = createLocalClearanceIntake();
  for (const [body, field] of [
    [{ ...lead, consent: 'true' }, 'consent'],
    [{ ...lead, propertySize: undefined }, 'propertySize'],
    [{ ...lead, email: undefined }, 'email'],
    [{ ...lead, price: 100 }, 'enquiry'],
    [{ ...lead, requiredDate: '2026-02-31' }, 'requiredDate'],
  ]) {
    const response = await send(fixture, body);
    assert.equal(response.code, 400);
    assert.deepEqual(response.result, { status: 'invalid', field });
  }
  assert.deepEqual(fixture.counts(), { enquiries: 0, notifications: 0 });
});

test('request perimeter refuses cross-site, wrong media type and oversized bodies', async () => {
  const fixture = createLocalClearanceIntake();
  assert.equal((await send(fixture, lead, { headers: { origin: 'https://example.test' } })).code, 403);
  assert.equal((await send(fixture, lead, { headers: {
    origin: 'http://127.0.0.1:4616', 'sec-fetch-site': 'cross-site', 'content-type': 'application/json',
  } })).code, 403);
  assert.equal((await send(fixture, lead, { headers: {
    origin: 'http://127.0.0.1:4616', 'content-type': 'application/x-www-form-urlencoded',
  } })).code, 415);
  assert.equal((await send(fixture, JSON.stringify({ ...lead, notes: 'a'.repeat(13_000) }))).code, 413);
  assert.deepEqual(fixture.counts(), { enquiries: 0, notifications: 0 });
});

test('concurrent normalized retries claim once, do not repeat notifications, and changed payload conflicts', async () => {
  const fixture = createLocalClearanceIntake();
  const [first, retry] = await Promise.all([
    send(fixture),
    send(fixture, { ...lead, submissionId: submissionId.toUpperCase(), suburb: ' Adelaide ',
      items: ['heavy', 'furniture'] }),
  ]);
  assert.equal(first.code, 201);
  assert.deepEqual(first.result, { status: 'accepted', submissionId });
  assert.equal(first.headers.get('Cache-Control'), 'no-store');
  assert.equal(retry.code, 200);
  assert.deepEqual(retry.result, { status: 'duplicate', submissionId });
  const conflict = await send(fixture, { ...lead, notes: 'Changed test fixture.' });
  assert.equal(conflict.code, 409);
  assert.deepEqual(conflict.result, { status: 'conflict' });
  assert.deepEqual(fixture.counts(), { enquiries: 1, notifications: 2 });
});

test('distinct enquiry keys admit independently', async () => {
  const fixture = createLocalClearanceIntake();
  const other = { ...lead, submissionId: '12345678-1234-4234-8234-123456789abd' };
  const results = await Promise.all([send(fixture), send(fixture, other)]);
  assert.deepEqual(results.map(({ code }) => code), [201, 201]);
  assert.deepEqual(fixture.counts(), { enquiries: 2, notifications: 4 });
});
