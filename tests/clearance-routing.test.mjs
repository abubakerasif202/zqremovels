import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('the legacy clearance outbox cron keeps its slash route and the public form avoids the legacy API', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.trailingSlash, true);
  assert.ok(config.crons.some(({ path }) => path === '/api/clearance-outbox/'));
  for (const file of ['clearance-quote.mjs', 'site-src/content/clearance/quote.html']) {
    assert.doesNotMatch(read(file), /\/api\/clearance-enquiry/);
  }
});
