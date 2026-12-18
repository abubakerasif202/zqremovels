import test from 'node:test';
import assert from 'node:assert/strict';
import { trackFormSubmit, trackFormSuccess } from '../analytics.mjs';

test('accepted quote event preserves receipt contract and suppresses legacy bridge duplicates', t => {
  const original = global.window;
  const records = new Map();
  const dataLayer = [];
  global.window = {
    dataLayer,
    sessionStorage: { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) },
  };
  dataLayer.push(['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]);
  t.after(() => { global.window = original; });
  dataLayer.push = function (event) {
    Array.prototype.push.call(this, event);
    // Mirror the publicly documented GTM bridge without sending external events.
    if (event.event === 'generate_lead' && event.form_name === 'quote_form' && !global.window.__zqQuoteSubmittedSent) {
      global.window.__zqQuoteSubmittedSent = true;
      this.push({ event: 'zq_quote_submitted', form_name: 'quote_form' });
    }
  };
  trackFormSubmit('quote_form');
  assert.equal(dataLayer.some(event => event.event === 'zq_quote_submitted'), false);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), true);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  const events = dataLayer.filter(event => event.event === 'zq_quote_submitted');
  assert.equal(events.length, 1);
  assert.equal(events[0].form_name, 'quote_form');
  assert.equal(events[0].submission_status, 'accepted');
  assert.equal(events[0].submission_id, '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14');
  global.window.__zqAcceptedLeads = new Set();
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  assert.equal(trackFormSuccess('quote_form', ''), false);
});

test('accepted quotes do not emit optional conversions while consent is denied', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied' }]];
  let continued = 0;
  global.window = { dataLayer, sessionStorage: { getItem: () => null, setItem: () => {} } };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14', () => continued++), true);
  assert.equal(dataLayer.some(entry => entry.event === 'zq_quote_submitted'), false);
  assert.equal(continued, 1, 'accepted enquiry journey continues without optional tracking');
});

// GTM's data model keeps the last value of each key, so a later bare zq_quote_submitted push
// (e.g. the legacy bridge) would inherit accepted/submission_id and convert again.
test('accepted event clears its submission keys from the GTM data model afterwards', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]];
  global.window = { dataLayer, sessionStorage: { getItem: () => null, setItem: () => {} } };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('contact-us_quote_1', '7c9e6679-7425-40de-944b-e07fc1f90ae7'), true);
  const accepted = dataLayer.find(event => event.event === 'zq_quote_submitted');
  // Reset only after GTM has processed the event, with no timeout, so it can never run before the
  // conversion tag reads the keys, whatever the load order of gtm.js.
  assert.equal(dataLayer.some(event => !Array.isArray(event) && !event.event), false);
  assert.equal(typeof accepted.eventCallback, 'function');
  assert.equal('eventTimeout' in accepted, false);
  accepted.eventCallback();
  const reset = dataLayer.at(-1);
  assert.equal(reset.event, undefined);
  for (const key of ['form_name', 'submission_status', 'submission_id', 'lead_id', 'source_form', 'lead_type']) {
    assert.equal(Object.hasOwn(reset, key) && reset[key] === undefined, true, key);
  }
});

test('acceptance without a redirect callback keeps the accepted contract', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]];
  global.window = { dataLayer, sessionStorage: { getItem: () => null, setItem: () => {} } };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('inline_enquiry', '9b2f4a1c-3d5e-4f60-8a7b-1c2d3e4f5a6b'), true);
  const accepted = dataLayer.find(event => event.event === 'zq_quote_submitted');
  assert.equal(accepted.form_name, 'quote_form');
  assert.equal(accepted.source_form, 'inline_enquiry');
  assert.equal(dataLayer.some(event => 'eventTimeout' in event), false);
  assert.equal(typeof dataLayer.find(event => event.event === 'generate_lead').eventCallback, 'function');
});

test('UUID case cannot bypass accepted receipt deduplication', t => {
  const original = global.window;
  global.window = { dataLayer: [['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]] };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('quote_form', '3F2B8C1E-9D4A-4B6F-8A1C-2E5D7F903B14'), true);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  for (const id of ['', 'not-a-uuid', '3f2b8c1e-9d4a-1b6f-8a1c-2e5d7f903b14']) assert.equal(trackFormSuccess('quote_form', id), false);
});
test('GA4 analytics event also clears inherited accepted keys', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]];
  global.window = { dataLayer };
  t.after(() => { global.window = original; });
  trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14');
  dataLayer.find(e => e.event === 'generate_lead').eventCallback();
  assert.equal(dataLayer.at(-1).submission_status, undefined);
});

// GTM has no GA4 tag, so the accepted lead reaches GA4 only through this direct gtag event,
// the same path phone and email clicks use. It needs analytics consent and fires once per lead.
function ga4Window(consent) {
  const gtagCalls = [];
  const dataLayer = [['consent', 'default', consent]];
  const win = {
    dataLayer,
    __analyticsConfig: { gaMeasurementId: 'G-TEST000001', gtmId: 'GTM-TEST' },
    __loadGtag: () => {},
    gtag: (...args) => gtagCalls.push(args),
    sessionStorage: { getItem: () => null, setItem: () => {} },
  };
  return { win, gtagCalls };
}

test('an accepted quote sends one generate_lead event to GA4 with analytics consent', t => {
  const original = global.window;
  const { win, gtagCalls } = ga4Window({ ad_storage: 'granted', analytics_storage: 'granted' });
  global.window = win;
  t.after(() => { global.window = original; });
  const leadId = '5d1c2b3a-4e5f-4a6b-9c7d-8e9f0a1b2c3d';
  assert.equal(trackFormSuccess('contact-us_quote_1', leadId), true);
  assert.equal(trackFormSuccess('contact-us_quote_1', leadId), false);
  const leads = gtagCalls.filter(([command, name]) => command === 'event' && name === 'generate_lead');
  assert.equal(leads.length, 1);
  assert.deepEqual(leads[0][2], {
    lead_type: 'removal_quote', form_name: 'quote_form', source_form: 'contact-us_quote_1',
    lead_id: leadId, send_to: 'G-TEST000001',
  });
});

test('an accepted quote sends nothing to GA4 without analytics consent', t => {
  const original = global.window;
  const { win, gtagCalls } = ga4Window({ ad_storage: 'granted', analytics_storage: 'denied' });
  global.window = win;
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('quote_form', '6e2d3c4b-5f60-4b7c-8d8e-9f0a1b2c3d4e'), true);
  assert.equal(gtagCalls.some(([command]) => command === 'event'), false);
  assert.equal(win.dataLayer.filter(event => event.event === 'zq_quote_submitted').length, 1, 'Ads path is unchanged');
});