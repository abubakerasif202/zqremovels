import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const readJson = (relative) => JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));

test('Next cutover configuration retains the Astro clearance outbox cron exactly', () => {
  const legacy = readJson('../../../vercel.json');
  const candidate = readJson('../vercel.json');
  assert.equal(candidate.framework, 'nextjs');
  assert.deepEqual(candidate.crons, [{
    path: '/api/clearance-outbox/',
    schedule: '* * * * *',
  }]);
  assert.deepEqual(candidate.crons, legacy.crons);
});

test('tracked Next route snapshot matches the root Astro Vercel contract', () => {
  const { redirects, rewrites } = readJson('../../../vercel.json');
  assert.equal(redirects.length, 383);
  assert.equal(rewrites.length, 2);
  assert.deepEqual(readJson('../lib/legacy-vercel-routes.json'), { redirects, rewrites });
});
