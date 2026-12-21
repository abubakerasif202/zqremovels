import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('moving copy does not promise a fixed price in advance', () => {
  const hills = fs.readFileSync('site-src/content/removalists-adelaide-hills/index.html', 'utf8');
  assert.doesNotMatch(hills, /quote is fixed/i);
  assert.match(hills, /In some cases we can assess the location and work on the day and offer a fixed price then\./);
  assert.doesNotMatch(fs.readFileSync('site-src/data/seo-v4.mjs', 'utf8'), /fixed interstate quote/i);
});
