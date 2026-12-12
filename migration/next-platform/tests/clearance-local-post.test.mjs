import assert from 'node:assert/strict';
import test from 'node:test';
import { createClearanceLocalPost } from '../lib/clearance-local-post.mjs';

const origin = 'http://127.0.0.1:4616';
const submissionId = '12345678-1234-4234-8234-123456789abc';
const sample = {
  submissionId, consent: 'yes', service: 'full', propertySize: '2-bedrooms',
  suburb: 'Adelaide', name: 'Synthetic Fixture', phone: '0400 000 000',
  email: 'fixture@example.test', notes: 'Synthetic fixture only.',
};

function post(values = sample, { json = true, headers = {}, body, url = origin, ip = '127.0.0.1:4616' } = {}) {
  return new Request(url + '/api/clearance-intake/', {
    method: 'POST',
    headers: {
      host: ip, origin, accept: json ? 'application/json' : 'text/html,application/xhtml+xml',
      'content-type': 'application/x-www-form-urlencoded',
      ...headers,
    },
    body: body ?? new URLSearchParams(values).toString(),
  });
}

test('POST stays inactive without the local adapter and denies forwarded or cross-site origins', async () => {
  const closed = createClearanceLocalPost(() => null);
  const disabled = await closed(post(sample, { url: 'http://localhost:4616' }));
  assert.equal(disabled.status, 503);
  assert.deepEqual(await disabled.json(), { status: 'unavailable' });

  let opens = 0;
  const handler = createClearanceLocalPost(() => { opens++; throw new Error('Fixture must not be opened.'); });
  for (const options of [
    { headers: { origin: 'https://example.test' } },
    { headers: { 'sec-fetch-site': 'cross-site' } },
    { url: 'http://192.0.2.1:4616' },
    { ip: 'example.test:4616' },
    { url: 'http://localhost:4616', ip: 'localhost:4616' },
  ]) {
    assert.equal((await handler(post(sample, options))).status, 403);
  }
  assert.equal(opens, 0);
});

test('URL-encoded consent, normalized fields and fixture email are validated before admission', async () => {
  let writes = 0;
  const handler = createClearanceLocalPost(() => ({
    admit({ submissionId: id, lead }) {
      writes++;
      assert.equal(id, submissionId);
      assert.equal(lead.consent, true);
      assert.equal(lead.suburb, 'Adelaide');
      assert.deepEqual(lead.items, ['furniture', 'heavy']);
      return { submissionId: id, status: 'accepted' };
    },
  }));

  for (const [values, options, field] of [
    [{ ...sample, consent: 'no' }, {}, 'consent'],
    [{ ...sample, email: 'example@example.com' }, {}, 'email'],
    [sample, { body: new URLSearchParams(sample).toString() + '&service=partial' }, undefined],
  ]) {
    const invalid = await handler(post(values, options));
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { status: 'invalid', ...(field ? { field } : {}) });
  }
  assert.equal(writes, 0);

  const body = new URLSearchParams({ ...sample, suburb: ' Adelaide ' }).toString() + '&items=heavy&items=furniture';
  const enhanced = await handler(post(sample, { body }));
  assert.equal(enhanced.status, 201);
  assert.equal(enhanced.headers.get('cache-control'), 'no-store');
  assert.equal(enhanced.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.deepEqual(await enhanced.json(), { status: 'accepted', submissionId });
  assert.equal(writes, 1);
});

test('native POST redirect carries no contact data and retains the reference for verification or retry', async () => {
  for (const [state, expected] of [
    ['accepted', '/get-clearance-quote/?result=accepted&submissionId=' + submissionId],
    ['duplicate', '/get-clearance-quote/?result=duplicate&submissionId=' + submissionId],
    ['pending', '/get-clearance-quote/?result=pending&submissionId=' + submissionId],
    ['conflict', '/get-clearance-quote/?result=conflict'],
  ]) {
    const handler = createClearanceLocalPost(() => ({
      admit: ({ submissionId: id }) => ({ submissionId: id, status: state }),
    }));
    const native = await handler(post(sample, { json: false }));
    assert.equal(native.status, 303);
    assert.equal(native.headers.get('location'), expected);
    assert.equal(await native.text(), '');
  }
});

test('unsupported media and streamed excess are rejected without admission', async () => {
  const handler = createClearanceLocalPost(() => ({
    admit() { assert.fail('Invalid body admitted'); },
  }));
  const unsupported = await handler(post(sample, { headers: { 'content-type': 'text/plain' } }));
  assert.equal(unsupported.status, 415);
  const oversize = await handler(post(sample, { body: 'notes=' + 'a'.repeat(13_000) }));
  assert.equal(oversize.status, 413);
});


test('ambiguous adapter failure reports pending without exposing provider errors', async () => {
  const handler = createClearanceLocalPost(() => ({
    admit() { throw new Error('Fixture database failed.'); },
  }));
  const response = await handler(post());
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Retry-After'), '5');
  assert.deepEqual(await response.json(), { status: 'pending', submissionId });
});
