import test from 'node:test';
import assert from 'node:assert/strict';
import { captureAttribution, getStoredAttribution, trackQuoteDiagnostic } from '../analytics.mjs';

test('legacy paid attribution storage respects denied and granted consent without analytics PII', t => {
  const original = global.window;
  const records = new Map();
  const dataLayer = [];
  global.window = {
    dataLayer,
    __analyticsConfig: { gtmId: 'GTM-WJGKPXFL' },
    location: { pathname: '/', search: '?gclid=fixture&gbraid=braid-a&wbraid=braid-b&utm_campaign=fixture' },
    sessionStorage: { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v), removeItem: k => records.delete(k) },
  };
  t.after(() => { global.window = original; });
  assert.deepEqual(captureAttribution(), {});
  assert.equal(records.size, 0);
  dataLayer.push(['consent', 'update', { ad_storage: 'granted', analytics_storage: 'granted' }]);
  assert.equal(captureAttribution().gbraid, 'braid-a');
  assert.equal(getStoredAttribution().wbraid, 'braid-b');
  trackQuoteDiagnostic('zq_quote_form_view');
  assert.deepEqual(dataLayer.at(-1), { event: 'zq_quote_form_view', form_name: 'quote_form' });
  dataLayer.push(['consent', 'update', { ad_storage: 'denied' }]);
  assert.deepEqual(getStoredAttribution(), {});
  captureAttribution();
  assert.equal(records.size, 0);
});

test('verified_v3 keeps paid attribution storage disabled while advertising consent remains denied', t => {
  const original = global.window;
  const records = new Map();
  const dataLayer = [['consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]];
  global.window = {
    dataLayer,
    __zqMeasurementConfig: {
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
    },
    __zqAnalyticsReadyPushed: true,
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/', search: '?gclid=fixture&gbraid=braid-a&wbraid=braid-b&utm_campaign=fixture' },
    sessionStorage: { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v), removeItem: k => records.delete(k) },
  };
  t.after(() => { global.window = original; });
  assert.deepEqual(captureAttribution(), {});
  assert.deepEqual(getStoredAttribution(), {});
  assert.equal(records.size, 0);
});
