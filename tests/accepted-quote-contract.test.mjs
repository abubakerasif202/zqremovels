import test from 'node:test';
import assert from 'node:assert/strict';
import { trackFormSubmit, trackFormSuccess } from '../analytics.mjs';

const verifiedConfig = {
  mode: 'verified_v3',
  pageType: 'moving',
  serviceCategory: 'removals',
  gtmId: 'GTM-N5B9KRS4',
  gaMeasurementId: null,
  metaPixelId: null,
  allowedProtocol: 'https:',
  allowedHostnames: ['zqremovalsadelaide.com.au'],
  productionOnly: true,
  allowLoopbackHttp: false,
};

test('verified_v3 emits exact PII-free generate_lead without zq_quote_submitted or submission identifiers', t => {
  const original = global.window;
  const records = new Map();
  const dataLayer = [];
  global.window = {
    dataLayer,
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/contact-us/' },
    __zqMeasurementConfig: verifiedConfig,
    __zqAnalyticsReadyPushed: true,
    sessionStorage: { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) },
  };
  dataLayer.push(['consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
  dataLayer.push(['consent', 'update', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
  t.after(() => { global.window = original; });

  trackFormSubmit('quote_form');
  assert.equal(dataLayer.some(event => event.event === 'generate_lead'), false);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), true);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  assert.equal(dataLayer.some(event => event.event === 'zq_quote_submitted'), false);

  const leads = dataLayer.filter(event => event.event === 'generate_lead');
  assert.equal(leads.length, 1);
  assert.deepEqual(leads[0], {
    event: 'generate_lead',
    analytics_allowed: true,
    page_type: 'moving',
    lead_type: 'moving',
    form_name: 'quote_form',
    service_category: 'removals',
  });
  assert.doesNotMatch(JSON.stringify(leads[0]), /submission_id|lead_id|3f2b8c1e/i);

  global.window.__zqAcceptedLeads = new Set();
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  assert.equal(trackFormSuccess('quote_form', ''), false);
});

test('verified_v3 does not emit generate_lead when consent is denied or withdrawn', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]];
  let continued = 0;
  global.window = {
    dataLayer,
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/contact-us/' },
    __zqMeasurementConfig: verifiedConfig,
    __zqAnalyticsReadyPushed: false,
    sessionStorage: { getItem: () => null, setItem: () => {} },
  };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14', () => continued++), false);
  assert.equal(dataLayer.some(entry => entry.event === 'generate_lead'), false);
  assert.equal(continued, 1, 'accepted enquiry journey continues without optional tracking');
});

test('legacy mode preserves receipt contract and clears inherited accepted keys', t => {
  const original = global.window;
  const dataLayer = [['consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }]];
  global.window = {
    dataLayer,
    __analyticsConfig: { gtmId: 'GTM-WJGKPXFL' },
    sessionStorage: { getItem: () => null, setItem: () => {} },
  };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('contact-us_quote_1', '7c9e6679-7425-40de-944b-e07fc1f90ae7'), true);
  const accepted = dataLayer.find(event => event.event === 'zq_quote_submitted');
  assert.equal(accepted.form_name, 'quote_form');
  assert.equal(accepted.submission_status, 'accepted');
  assert.equal(accepted.submission_id, '7c9e6679-7425-40de-944b-e07fc1f90ae7');
  accepted.eventCallback();
  const reset = dataLayer.at(-1);
  for (const key of ['form_name', 'submission_status', 'submission_id', 'lead_id', 'source_form', 'lead_type']) {
    assert.equal(Object.hasOwn(reset, key) && reset[key] === undefined, true, key);
  }
});

test('UUID case cannot bypass accepted receipt deduplication', t => {
  const original = global.window;
  global.window = {
    dataLayer: [['consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied' }]],
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/contact-us/' },
    __zqMeasurementConfig: verifiedConfig,
    __zqAnalyticsReadyPushed: true,
  };
  t.after(() => { global.window = original; });
  assert.equal(trackFormSuccess('quote_form', '3F2B8C1E-9D4A-4B6F-8A1C-2E5D7F903B14'), true);
  assert.equal(trackFormSuccess('quote_form', '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14'), false);
  for (const id of ['', 'not-a-uuid', '3f2b8c1e-9d4a-1b6f-8a1c-2e5d7f903b14']) {
    assert.equal(trackFormSuccess('quote_form', id), false);
  }
});
