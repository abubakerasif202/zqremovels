import test from 'node:test';
import assert from 'node:assert/strict';
import { trackQuoteValidationError } from '../analytics.mjs';

function withWindow(t, consent) {
  const original = global.window;
  const dataLayer = [['consent', 'default', consent]];
  global.window = { dataLayer };
  t.after(() => { global.window = original; });
  return dataLayer;
}

const granted = { ad_storage: 'granted', analytics_storage: 'granted' };
const denied = { ad_storage: 'denied', analytics_storage: 'denied' };

test('a rejected quote field is reported by field name only, with consent', t => {
  const dataLayer = withWindow(t, granted);
  trackQuoteValidationError('pickup_suburb');
  const events = dataLayer.filter(entry => entry.event === 'zq_quote_validation_error');
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { event: 'zq_quote_validation_error', form_name: 'quote_form', reason: 'pickup_suburb' });
});

test('anything that is not a plain field name is reported as unknown, never as the raw value', t => {
  const dataLayer = withWindow(t, granted);
  for (const raw of ['jane@example.com', '0433 819 989', 'a'.repeat(80), '', undefined, 'x y']) trackQuoteValidationError(raw);
  const reasons = dataLayer.filter(entry => entry.event === 'zq_quote_validation_error').map(entry => entry.reason);
  assert.deepEqual(reasons, Array(6).fill('unknown'));
  assert.doesNotMatch(JSON.stringify(dataLayer), /jane@|0433|aaaa/);
});

test('no validation event is sent while optional tracking is denied', t => {
  const dataLayer = withWindow(t, denied);
  trackQuoteValidationError('phone');
  assert.equal(dataLayer.some(entry => entry.event === 'zq_quote_validation_error'), false);
});
