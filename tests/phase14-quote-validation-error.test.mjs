import test from 'node:test';
import assert from 'node:assert/strict';
import { trackQuoteValidationError } from '../analytics.mjs';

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

function withWindow(t, consent, extra = {}) {
  const original = global.window;
  const dataLayer = [['consent', 'default', consent]];
  global.window = { dataLayer, ...extra };
  t.after(() => { global.window = original; });
  return dataLayer;
}

const granted = { ad_storage: 'granted', analytics_storage: 'granted' };
const analyticsOnly = { ad_storage: 'denied', analytics_storage: 'granted' };
const denied = { ad_storage: 'denied', analytics_storage: 'denied' };

test('verified_v3 reports validation error as PII-free moving_quote_error without field values or names', t => {
  const dataLayer = withWindow(t, analyticsOnly, {
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/contact-us/' },
    __zqMeasurementConfig: verifiedConfig,
    __zqAnalyticsReadyPushed: true,
  });
  for (const raw of ['pickup_suburb', 'jane@example.com', '0433 819 989']) {
    trackQuoteValidationError(raw);
  }
  const events = dataLayer.filter(entry => entry.event === 'moving_quote_error');
  assert.equal(events.length, 3);
  for (const evt of events) {
    assert.deepEqual(evt, {
      event: 'moving_quote_error',
      analytics_allowed: true,
      page_type: 'moving',
      service_category: 'removals',
      form_name: 'quote_form',
      cta_location: 'form',
    });
  }
  assert.doesNotMatch(JSON.stringify(dataLayer), /pickup_suburb|jane@|0433/);
});

test('verified_v3 emits no moving_quote_error while analytics consent is denied', t => {
  const dataLayer = withWindow(t, denied, {
    location: { protocol: 'https:', hostname: 'zqremovalsadelaide.com.au', pathname: '/contact-us/' },
    __zqMeasurementConfig: verifiedConfig,
    __zqAnalyticsReadyPushed: false,
  });
  trackQuoteValidationError('phone');
  assert.equal(dataLayer.some(entry => entry.event === 'moving_quote_error'), false);
});

test('legacy mode reports rejected quote field by plain field name only', t => {
  const dataLayer = withWindow(t, granted, { __analyticsConfig: { gtmId: 'GTM-WJGKPXFL' } });
  trackQuoteValidationError('pickup_suburb');
  const events = dataLayer.filter(entry => entry.event === 'zq_quote_validation_error');
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { event: 'zq_quote_validation_error', form_name: 'quote_form', reason: 'pickup_suburb' });

  for (const raw of ['jane@example.com', '0433 819 989', 'a'.repeat(80), '', undefined, 'x y']) {
    trackQuoteValidationError(raw);
  }
  const reasons = dataLayer.filter(entry => entry.event === 'zq_quote_validation_error').slice(1).map(entry => entry.reason);
  assert.deepEqual(reasons, Array(6).fill('unknown'));
  assert.doesNotMatch(JSON.stringify(dataLayer), /jane@|0433|aaaa/);
});

test('legacy mode sends no validation event while optional tracking is denied', t => {
  const dataLayer = withWindow(t, denied, { __analyticsConfig: { gtmId: 'GTM-WJGKPXFL' } });
  trackQuoteValidationError('phone');
  assert.equal(dataLayer.some(entry => entry.event === 'zq_quote_validation_error'), false);
});
