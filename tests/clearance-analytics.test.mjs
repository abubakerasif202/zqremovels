import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createClearanceAcceptedTracker, createGa4OnlyClearanceDeliverer } from '../clearance-analytics.mjs';
import { initClearanceQuote } from '../clearance-quote.mjs';
import { approvedClearanceRelease, clearanceReadiness } from '../lib/clearance/activation.server.mjs';
import serviceData from '../lib/clearance/services.cjs';

const mockProvider = 'https://provider.invalid/submit';
const now = 1_800_000_000_000;
const allowedServices = Object.keys(serviceData.clearanceServices);
const sensitiveFields = [
  ['name', 'Fixture Name'],
  ['phone', '0400000000'],
  ['email', 'private@example.invalid'],
  ['suburb', 'Andrews Farm'],
  ['propertyType', 'house'],
  ['access', 'stairs'],
  ['retain', 'Family album in hall'],
  ['notes', 'Sensitive fixture note'],
];

const choice = (analytics, advertising = false, updatedAt = now - 1000) =>
  'zq_consent_v1=' + encodeURIComponent(JSON.stringify({ version: 1, analytics, advertising, updatedAt }));

const accepted = () => ({ ok: true, json: async () => ({ success: true }) });
const rejected = () => ({ ok: true, json: async () => ({ success: false }) });
const httpError = () => ({ ok: false, json: async () => ({ success: true }) });

function createDomFormFixture(t, { cookie = choice(true), service = 'estate', replies = [accepted], tracking = true, deliverOverride } = {}) {
  let currentCookie = cookie;
  const requests = [];
  const events = [];
  const listeners = new Map();

  const control = { disabled: false };
  const status = { textContent: '', focus() {} };
  const confirmation = { hidden: true, focus() {} };
  const serviceField = {
    value: service,
    options: allowedServices.map(v => ({ value: v })),
  };
  const notesField = { value: 'Sensitive fixture note', disabled: false, maxLength: 800, closest: () => ({ after() {} }) };
  const requiredDateField = { value: '', min: '' };
  const form = {
    hidden: false,
    valid: true,
    elements: {
      namedItem(name) {
        if (name === 'service') return serviceField;
        if (name === 'notes') return notesField;
        if (name === 'requiredDate') return requiredDateField;
        if (name === 'partnerRole') return { disabled: true };
        return null;
      },
    },
    getAttribute: name => name === 'action' ? mockProvider : null,
    querySelector(selector) {
      if (selector === '[data-clearance-status]') return status;
      if (selector === '[data-clearance-submit]') return control;
      return null;
    },
    parentElement: {
      querySelector: selector => selector === '[data-clearance-confirmation]' ? confirmation : null,
    },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    reportValidity: () => form.valid,
    reset() {},
  };

  const prevFetch = globalThis.fetch;
  const prevFormData = globalThis.FormData;
  globalThis.fetch = async (url, init) => {
    requests.push({ url, body: JSON.parse(init.body) });
    const next = replies.length > 1 ? replies.shift() : replies[0];
    return next();
  };
  globalThis.FormData = class {
    entries() {
      return [...sensitiveFields, ['service', serviceField.value], ['redirect', 'https://example.invalid/thanks']];
    }
    [Symbol.iterator]() { return this.entries()[Symbol.iterator](); }
  };
  t.after(() => {
    globalThis.fetch = prevFetch;
    globalThis.FormData = prevFormData;
  });

  const deliver = deliverOverride || (event => events.push(event));
  const beginAcceptedTracking = tracking
    ? createClearanceAcceptedTracker({ readCookie: () => currentCookie, now: () => now, services: allowedServices, deliver })
    : undefined;

  const mount = () => initClearanceQuote(form, { search: '', beginAcceptedTracking });
  mount();

  return {
    form,
    control,
    status,
    confirmation,
    requests,
    events,
    mount,
    setCookie: value => { currentCookie = value; },
    submit: () => listeners.get('submit')({ preventDefault() {} }),
  };
}

test('consented accepted clearance enquiry emits exactly one PII-free event', async t => {
  const f = createDomFormFixture(t, { service: 'estate' });
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.confirmation.hidden, false);
  assert.equal(f.events.length, 1);
  const [event] = f.events;
  assert.equal(event.name, 'clearance_enquiry_accepted');
  assert.deepEqual(Object.keys(event.params).sort(), ['lead_type', 'service_category']);
  assert.equal(event.params.lead_type, 'clearance');
  assert.equal(event.params.service_category, 'property_clearance');

  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /lead_id|submission_id|form_name/i);
  for (const [, sensitiveValue] of sensitiveFields) {
    assert.equal(serialized.includes(sensitiveValue), false, `leaked ${sensitiveValue}`);
  }
});

for (const [label, cookie] of [
  ['missing cookie', ''],
  ['analytics denied', choice(false, false)],
  ['advertising-only consent', choice(false, true)],
  ['malformed cookie', 'zq_consent_v1=%7Bbad'],
  ['expired cookie (>180 days)', choice(true, false, now - 181 * 24 * 60 * 60 * 1000)],
  ['future updatedAt timestamp', choice(true, false, now + 60_000)],
  ['duplicate consent cookies', `${choice(true)}; ${choice(true)}`],
]) {
  test(`${label} suppresses clearance acceptance event`, async t => {
    const f = createDomFormFixture(t, { cookie });
    await f.submit();
    assert.equal(f.requests.length, 1);
    assert.equal(f.confirmation.hidden, false);
    assert.deepEqual(f.events, []);
  });
}

for (const [description, reply] of [
  ['provider rejection', rejected],
  ['HTTP rejection with inconsistent provider JSON', httpError],
  ['network error', () => { throw new Error('mock offline'); }],
]) {
  test(`${description} emits nothing and leaves retry available`, async t => {
    const f = createDomFormFixture(t, { replies: [reply] });
    await f.submit();
    assert.equal(f.requests.length, 1);
    assert.equal(f.confirmation.hidden, true);
    assert.equal(f.control.disabled, false);
    assert.match(f.status.textContent, /could not confirm/i);
    assert.deepEqual(f.events, []);
  });
}

test('native validation blocks submission and tracking', async t => {
  const f = createDomFormFixture(t);
  f.form.valid = false;
  await f.submit();
  assert.deepEqual(f.requests, []);
  assert.deepEqual(f.events, []);
});

test('double-click during a pending request creates one request and one event', async t => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const f = createDomFormFixture(t, { replies: [() => pending] });
  const first = f.submit();
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.control.disabled, true);
  resolve(accepted());
  await first;
  assert.equal(f.events.length, 1);
});

test('a rejected request followed by acceptance emits only the one accepted event', async t => {
  const f = createDomFormFixture(t, { replies: [rejected, accepted] });
  await f.submit();
  await f.submit();
  assert.equal(f.requests.length, 2);
  assert.equal(f.events.length, 1);
});

test('a network failure followed by successful retry emits only the accepted event', async t => {
  const f = createDomFormFixture(t, { replies: [() => { throw new Error('mock offline'); }, accepted] });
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
  const f = createDomFormFixture(t);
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
  const f = createDomFormFixture(t, { replies: [() => pending] });
  const submission = f.submit();
  f.setCookie(choice(false));
  resolve(accepted());
  await submission;
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);
});

test('granting while acceptance is pending does not retroactively track a denied attempt', async t => {
  const f = createDomFormFixture(t, {
    cookie: choice(false),
    replies: [() => { f.setCookie(choice(true)); return accepted(); }],
  });
  await f.submit();
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);
});

test('unapproved service strings are never copied into the event payload', async t => {
  const f = createDomFormFixture(t, { service: 'not-allowed-private@example.invalid' });
  await f.submit();
  assert.equal(f.confirmation.hidden, false);
  assert.equal(f.events.length, 1);
  assert.equal(f.events[0].params.service_category, 'property_clearance');
  assert.doesNotMatch(JSON.stringify(f.events[0]), /private@example/);
});

test('acceptance callbacks are one-shot and emit the exact PII-free contract for independently accepted attempts', () => {
  const seen = [];
  const begin = createClearanceAcceptedTracker({
    readCookie: () => choice(true),
    now: () => now,
    services: allowedServices,
    deliver: event => seen.push(event),
  });
  const first = begin('estate');
  first();
  first();
  begin('estate')();
  assert.equal(seen.length, 2);
  assert.deepEqual(seen[0], { name: 'clearance_enquiry_accepted', params: { lead_type: 'clearance', service_category: 'property_clearance' } });
  assert.deepEqual(seen[1], { name: 'clearance_enquiry_accepted', params: { lead_type: 'clearance', service_category: 'property_clearance' } });
});

test('GA4-only deliverer targets the verified measurement ID via gtag and never touches Ads, GTM dataLayer, or Meta Pixel', async t => {
  const gtagCalls = [];
  const forbiddenTouches = [];
  globalThis.dataLayer = { push: (...args) => forbiddenTouches.push(['dataLayer', ...args]) };
  globalThis.fbq = (...args) => forbiddenTouches.push(['fbq', ...args]);
  t.after(() => {
    delete globalThis.dataLayer;
    delete globalThis.fbq;
  });

  const deliver = createGa4OnlyClearanceDeliverer({
    measurementId: 'G-887EXC1LVD',
    gtag: (...args) => gtagCalls.push(args),
  });

  const f = createDomFormFixture(t, { service: 'garage-shed', deliverOverride: deliver });
  await f.submit();

  assert.deepEqual(forbiddenTouches, []);
  assert.equal(gtagCalls.length, 1);
  const [command, eventName, params] = gtagCalls[0];
  assert.equal(command, 'event');
  assert.equal(eventName, 'clearance_enquiry_accepted');
  assert.deepEqual(params, {
    send_to: 'G-887EXC1LVD',
    lead_type: 'clearance',
    service_category: 'property_clearance',
  });

  assert.throws(() => createGa4OnlyClearanceDeliverer({ measurementId: 'AW-18413688842', gtag: () => {} }), /measurement ID/i);
  assert.throws(() => createGa4OnlyClearanceDeliverer({ measurementId: 'GTM-N5B9KRS4', gtag: () => {} }), /measurement ID/i);
});

test('clearance-quote.mjs remains decoupled from Google SDKs and build pipeline bundles clearance-analytics.mjs cleanly', async t => {
  const f = createDomFormFixture(t, { tracking: false });
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.equal(f.confirmation.hidden, false);
  assert.deepEqual(f.events, []);

  const quoteScript = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(quoteScript, /clearance-analytics\.mjs|gtag|googletagmanager|dataLayer|google-analytics|doubleclick|fbq|zq_quote_submitted|generate_lead/i);

  const buildScript = readFileSync(new URL('../scripts/build-site.mjs', import.meta.url), 'utf8');
  assert.match(buildScript, /clearance-analytics\.mjs/);

  const readiness = clearanceReadiness({
    ZQ_CLEARANCE_PUBLIC_PAGES: '1',
    ZQ_CLEARANCE_LIVE_ENQUIRIES: '1',
    ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS: '1',
    ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '1',
    ZQ_CLEARANCE_ANALYTICS: '1',
  });
  assert.equal(approvedClearanceRelease.consentedAnalytics, undefined);
  assert.equal(readiness.ready, false);
  assert.equal(readiness.capabilities.find(c => c.name === 'analytics').enabled, false);
});
