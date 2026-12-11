import assert from 'node:assert/strict';
import { test } from 'node:test';
import { legacyApisEnabled } from '../lib/legacy-api-mode.mjs';

test('legacy API runtime requires explicit production deployment and opt-in', () => {
  const production = { VERCEL: '1', VERCEL_ENV: 'production', ZQ_LEGACY_APIS_ENABLED: '1' };
  assert.equal(legacyApisEnabled(production), true);
  assert.equal(legacyApisEnabled({ ...production, VERCEL_TARGET_ENV: 'production' }), true);
  assert.equal(legacyApisEnabled({ ...production, VERCEL_TARGET_ENV: 'staging' }), false);
  assert.equal(legacyApisEnabled({ ...production, VERCEL_ENV: 'preview' }), false);
  assert.equal(legacyApisEnabled({ ...production, VERCEL_ENV: 'development' }), false);
  assert.equal(legacyApisEnabled({ ...production, ZQ_LEGACY_APIS_ENABLED: '0' }), false);
  assert.equal(legacyApisEnabled({ ...production, VERCEL: undefined }), false);
  assert.equal(legacyApisEnabled({ ZQ_LEGACY_APIS_ENABLED: '1' }), false);
});
