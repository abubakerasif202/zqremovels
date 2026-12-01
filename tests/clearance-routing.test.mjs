import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// With trailingSlash on, Vercel answers /api/name with a 308 to /api/name/.
// The enquiry client uses redirect: 'error' and Vercel Cron never follows redirects.
test('clearance API callers use the slash form that Vercel serves without redirecting', () => {
  assert.equal(JSON.parse(read('vercel.json')).trailingSlash, true);
  const callers = [
    ...read('clearance-quote.mjs').matchAll(/['"](\/api\/[^'"]*)['"]/g),
    ...read('site-src/content/clearance/quote.html').matchAll(/action="(\/api\/[^"]*)"/g),
  ].map(match => match[1]);
  assert.equal(callers.length, 2);
  for (const path of callers) assert.equal(path, '/api/clearance-enquiry/');
});
