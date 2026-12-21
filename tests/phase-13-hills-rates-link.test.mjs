import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the Adelaide Hills page links to the published rates from its own copy', () => {
  const source = fs.readFileSync('site-src/content/removalists-adelaide-hills/index.html', 'utf8');
  assert.match(source, /<a href="\/removalists-adelaide-prices\/">published crew rates<\/a>/);
});
