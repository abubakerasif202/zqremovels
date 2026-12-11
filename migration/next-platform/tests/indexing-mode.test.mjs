import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveIndexingMode } from '../lib/indexing-mode.mjs';

test('only explicit Vercel Preview builds can host this candidate', () => {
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
  ]) {
    assert.throws(() => resolveIndexingMode({ ...environment, ZQ_VERCEL_PREVIEW: '1' }), /protected Vercel Preview/);
  }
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
