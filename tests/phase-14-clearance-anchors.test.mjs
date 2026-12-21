import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const source = readFileSync('site-src/data/clearance-pages.mjs', 'utf8');
const build = readFileSync('scripts/build-site.mjs', 'utf8');

test('clearance service pages describe the cost link, except frozen commercial clearance', () => {
  assert.match(source, /slug === 'commercial-clearance-adelaide' \? 'Read the pricing guide' : 'What affects house clearance costs in Adelaide'/);
  assert.equal(typeof clearanceReleasePages, 'function');
});

test('cost and estate intent link to their own primary pages behind the clearance switch', () => {
  const block = build.slice(build.indexOf('const clearanceContextLinks'), build.indexOf('const regionalContextLinks'));
  assert.match(block, /href="\/house-clearance-prices-adelaide\/">how house clearance costs are assessed in Adelaide/);
  assert.match(block, /href="\/deceased-estate-clearance-adelaide\/">deceased estate clearance in Adelaide/);
});
