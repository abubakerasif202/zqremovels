import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createClearanceAcceptedTracker } from '../clearance-analytics.mjs';
import { initClearanceQuote } from '../clearance-quote.mjs';
import serviceData from '../lib/clearance/services.cjs';

const mockProvider = 'https://provider.invalid/submit';
const now = 1_800_000_000_000;
const allowedServices = Object.keys(serviceData.clearanceServices);
const fields = [
  ['name', 'Fixture Name'],
  ['phone', '000-000-000'],
  ['email', 'private@example.invalid'],
  ['address', 'Fixture Address'],
  ['notes', 'Sensitive fixture note'],
  ['files', 'fixture-private.pdf'],
  ['redirect', 'https://site.invalid/confirmation'],
];

function choice(analytics, overrides = {}) {
  return 'zq_consent_v1=' + encodeURIComponent(JSON.stringify({
    version: 1, analytics, advertising: true, updatedAt: now, ...overrides,
  }));
}

function fixture(t, { cookie = choice(true), service = 'estate', replies = [], tracking = true } = {}) {
  const events = [];
  const requests = [];
  const tracker = createClearanceAcceptedTracker({
    readCookie: () => cookie,
    now: () => now,
    services: allowedServices,
    deliver: event => events.push(event),
  });

  let handler;
  const control = { disabled: false };
  const status = { textContent: '', focus() {} };
  const confirmation = { hidden: true, focus() {} };
  const form = {
    hidden: true,
    valid: true,
    getAttribute: () => mockProvider,
    parentElement: { querySelector: () => confirmation },
    querySelector: selector => selector === '[data-clearance-submit]' ? control : status,
    elements: { namedItem: () => ({ value: service, options: [] }) },
    addEventListener: (event, callback) => { assert.equal(event, 'submit'); handler = callback; },
    reportValidity() { return this.valid; },
    reset() {},
  };

  const originalFormData = globalThis.FormData;
  globalThis.FormData = class {
    [Symbol.iterator]() { return [...fields, ['service', service]][Symbol.iterator](); }
  };
  t.after(() => { globalThis.FormData = originalFormData; });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body) });
    assert.equal(url, mockProvider, 'only the mocked provider is contacted');
    return await (replies.shift()?.() ?? accepted());
  });

  function mount() {
    initClearanceQuote(form, {
      search: '?email=private%40example.invalid&gclid=never-export',
      beginAcceptedTracking: tracking ? tracker : undefined,
    });
  }
  mount();
  return {
    events, requests, form, control, status, confirmation, mount,
    submit: () => handler({ preventDefault() {} }),
    setCookie: header => { cookie = header; },
  };
}

const accepted = () => ({ ok: true, json: async () => ({ success: true, receipt: 'private-receipt' }) });
const rejected = () => ({ ok: true, json: async () => ({ success: false }) });
const httpError = () => ({ ok: false, json: async () => ({ success: true }) });

test('a provider-accepted consented clearance emits one allowlisted GA4 event; no extra HTTP request', async t => {
  const f = fixture(t);
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].body.replyto, 'private@example.invalid');
  assert.equal(f.confirmation.hidden, false);
  assert.equal(f.events.length, 1);
  const [{ name, params }] = f.events;
  assert.equal(name, 'clearance_enquiry_accepted');
  assert.deepEqual(Object.keys(params).sort(), ['form_name', 'lead_id', 'lead_type', 'service_category']);
  assert.equal(params.form_name, 'clearance_quote');
  assert.equal(params.lead_type, 'property_clearance');
  assert.equal(params.service_category, 'estate');
  assert.match(params.lead_id, /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i);
  assert.doesNotMatch(JSON.stringify(f.events), /private|fixture|gclid|referrer|value|generate_lead|zq_quote_submitted/i);
});

for (const [description, cookie] of [
  ['absent', ''],
  ['denied', choice(false)],
  ['unavailable', null],
  ['malformed', 'zq_consent_v1=%'],
  ['duplicate and ambiguous', choice(true) + '; ' + choice(false)],
  ['expired', choice(true, { updatedAt: now - (180 * 24 * 60 * 60 * 1_000) })],
  ['future-dated', choice(true, { updatedAt: now + 1 })],
  ['incompatible', choice(true, { advertising: undefined })],
]) {
  test(description + ' analytics consent never blocks an accepted enquiry or emits an event', async t => {
    const f = fixture(t, { cookie });
    await f.submit();
    assert.equal(f.requests.length, 1);
    assert.equal(f.confirmation.hidden, false);
    assert.deepEqual(f.events, []);
  });
}

for (const [description, reply] of [
  ['provider rejection', rejected],
  ['HTTP rejection with inconsistent provider JSON', httpError],
  ['network error', () => { throw Error('mock offline'); }],
]) {
  test(description + ' emits nothing and leaves retry available', async t => {
    const f = fixture(t, { replies: [reply] });
    await f.submit();
    assert.equal(f.requests.length, 1);
    assert.equal(f.confirmation.hidden, true);
    assert.equal(f.control.disabled, false);
    assert.match(f.status.textContent, /could not confirm/i);
    assert.deepEqual(f.events, []);
  });
}

test('native validation blocks submission and tracking', async t => {
  const f = fixture(t);
  f.form.valid = false;
  await f.submit();
  assert.deepEqual(f.requests, []);
  assert.deepEqual(f.events, []);
});

test('double-click during a pending request creates one request and one event', async t => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const f = fixture(t, { replies: [() => pending] });
  const first = f.submit();
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.control.disabled, true);
  resolve(accepted());
  await first;
  assert.equal(f.events.length, 1);
});

test('a rejected request followed by acceptance emits only the one accepted event', async t => {
  const f = fixture(t, { replies: [rejected] });
  await f.submit();
  await f.submit();
  assert.equal(f.requests.length, 2);
  assert.equal(f.events.length, 1);
});

test('a network failure followed by successful retry emits only the accepted event', async t => {
  const f = fixture(t, { replies: [() => { throw new Error('mock offline'); }, accepted] });
  await f.submit();
  assert.equal(f.control.disabled, false);
  assert.equal(f.confirmation.hidden, true);
  assert.deepEqual(f.events, []);

  await f.submit();
  assert.equal(f.requests.length, 2);
  assert.equal(f.confirmation.hidden, false);
  assert.equal(f.events.length, 1);
});

test('post-success submit and confirmation reload do not replay the event', async t => {
  const f = fixture(t);
  await f.submit();
  await f.submit();
  f.form.hidden = true;
  f.confirmation.hidden = true;
  f.mount();
  assert.equal(f.confirmation.hidden, true);
  assert.equal(f.requests.length, 1);
  assert.equal(f.events.length, 1);
});

test('withdrawal while acceptance is pending prevents tracking', async t => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const f = fixture(t, { replies: [() => pending] });
  const submission = f.submit();
  f.setCookie(choice(false));
  resolve(accepted());
  await submission;
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);
});

test('granting while acceptance is pending does not retroactively track a denied attempt', async t => {
  const f = fixture(t, { cookie: choice(false), replies: [() => { f.setCookie(choice(true)); return accepted(); }] });
  await f.submit();
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);
});

test('unapproved service strings are never copied into the event payload', async t => {
  const f = fixture(t, { service: 'not-allowed-private@example.invalid' });
  await f.submit();
  assert.equal(f.confirmation.hidden, false);
  assert.equal(f.events.length, 1);
  assert.equal('service_category' in f.events[0].params, false);
});

test('acceptance callbacks are one-shot with distinct IDs for independently accepted attempts', () => {
  const seen = [];
  const begin = createClearanceAcceptedTracker({
    readCookie: () => choice(true), now: () => now, services: allowedServices,
    deliver: event => seen.push(event),
  });
  const a = begin('estate');
  a();
  a();
  begin('estate')();
  assert.equal(seen.length, 2);
  assert.notEqual(seen[0].params.lead_id, seen[1].params.lead_id);
});

test('production-shaped quote initialization has no analytics binding', async t => {
  const f = fixture(t, { tracking: false });
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);
  const source = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /clearance-analytics\.mjs|gtag|googletagmanager|dataLayer|google-analytics|doubleclick/i);
});
