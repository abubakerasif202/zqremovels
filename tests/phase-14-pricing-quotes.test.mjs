import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (slug) => readFileSync(`site-dist/${slug}/index.html`, 'utf8');
const prices = read('removalists-adelaide-prices');
const guide = read('adelaide-moving-guides/removalists-cost-adelaide');

test('prices page answers how to get a removal quote without promising a fixed total', () => {
  assert.match(prices, /id="get-a-quote"/);
  assert.match(prices, /<h2[^>]*>How to get a removal quote<\/h2>/);
  const section = prices.slice(prices.indexOf('id="get-a-quote"'), prices.indexOf('id="get-a-quote"') + 1400);
  assert.match(section, /href="\/contact-us\/#quote-form"/);
  assert.match(section, /href="tel:0433819989"/);
  assert.doesNotMatch(section, /fixed price|fixed total|free quote|guarantee/i);
  assert.match(prices, /How do I get a removalist quote in Adelaide\?/);
});

test('cost guide points price and quote intent at the prices page', () => {
  assert.match(guide, /<a href="\/removalists-adelaide-prices\/">removalists Adelaide prices and hourly rates<\/a>/);
  assert.match(guide, /<a href="\/removalists-adelaide-prices\/#get-a-quote">how to get a removal quote<\/a>/);
});
