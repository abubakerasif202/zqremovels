import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveIndexingMode } from '../lib/indexing-mode.mjs';

test('Preview requires an explicit opt-in and rejects local fixtures', () => {
  assert.equal(resolveIndexingMode({}), 'local');
  const preview = { VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_TARGET_ENV: 'preview' };
  assert.throws(() => resolveIndexingMode(preview), /protected Vercel Preview/);
  assert.equal(resolveIndexingMode({ ...preview, ZQ_VERCEL_PREVIEW: '1' }), 'hosted-preview');
  for (const environment of [
    { ...preview, VERCEL_ENV: 'production' },
    { ...preview, VERCEL_TARGET_ENV: 'custom-production' },
    { VERCEL_ENV: 'preview' },
    { VERCEL: '1' },
    { ...preview, ZQ_LOCAL_INDEXING_FIXTURE: '1' },
    { ...preview, ZQ_PUBLIC_QUOTE_MOCK: '1' },
  ]) {
    assert.throws(() => resolveIndexingMode({ ...environment, ZQ_VERCEL_PREVIEW: '1' }), /protected Vercel Preview/);
  }
});

test('Vercel production is explicit, quote-enabled, legacy-enabled, and fixture-free', () => {
  const production = {
    VERCEL: '1',
    VERCEL_ENV: 'production',
    VERCEL_TARGET_ENV: 'production',
    ZQ_VERCEL_PRODUCTION: '1',
    ZQ_PUBLIC_QUOTES: '1',
    ZQ_WEB3FORMS_PUBLIC_KEY: 'aaaaaaaa-2222-4333-8444-cccccccccccc',
    ZQ_LEGACY_APIS_ENABLED: '1',
  };
  assert.equal(resolveIndexingMode(production), 'hosted-production');
  assert.equal(resolveIndexingMode({ ...production, VERCEL_TARGET_ENV: undefined }), 'hosted-production');
  assert.throws(() => resolveIndexingMode({ ...production, ZQ_VERCEL_PRODUCTION: undefined }), /production hosting requires explicit opt-in/);
  for (const key of ['ZQ_PUBLIC_QUOTES', 'ZQ_WEB3FORMS_PUBLIC_KEY', 'ZQ_LEGACY_APIS_ENABLED']) {
    assert.throws(() => resolveIndexingMode({ ...production, [key]: undefined }), /requires live quote and legacy API configuration/);
  }
  for (const key of ['ZQ_PUBLIC_QUOTE_MOCK', 'ZQ_CLEARANCE_LOCAL_DB', 'ZQ_MOVING_LOCAL_DB', 'ZQ_BOOKING_LOCAL_DB']) {
    assert.throws(() => resolveIndexingMode({ ...production, [key]: '1' }), /without fixtures/);
  }
  assert.throws(() => resolveIndexingMode({ ...production, VERCEL_TARGET_ENV: 'staging' }), /restricted/);
  assert.equal(resolveIndexingMode({ ZQ_VERCEL_PRODUCTION: '1' }), 'local');
});

test('indexable rendering is restricted to explicitly selected, disconnected local builds', () => {
  const fixture = { NODE_ENV: 'production', ZQ_LOCAL_INDEXING_FIXTURE: '1' };
  assert.equal(resolveIndexingMode(fixture), 'local-indexing-fixture');
  assert.equal(resolveIndexingMode({ ...fixture, ZQ_LOCAL_INDEXING_FIXTURE: 'true' }), 'local');
  assert.throws(() => resolveIndexingMode({ ...fixture, NODE_ENV: 'development' }), /local production-mode rendering/);
  for (const blocked of ['CI', 'ZQ_MOVING_LOCAL_DB', 'ZQ_CLEARANCE_LOCAL_DB', 'ZQ_BOOKING_LOCAL_DB']) {
    assert.throws(() => resolveIndexingMode({ ...fixture, [blocked]: '1' }), /without intake fixtures/);
  }
});
