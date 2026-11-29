import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { movingRates } from '../site-src/data/business.mjs';

// The published rate set comes from the shared pricing source so a rate change cannot leave this test stale.
// Titles quote the GST-inclusive figure, which leads each rate phrase ("$71.50 per 30 minutes inc GST ($65 ex GST)").
const publishedPrices = [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck]
  .map((rate) => rate.match(/\$\d+(?:\.\d{2})?/)[0]);

const dist = path.resolve('site-dist');
const read = (output) => fs.readFileSync(path.join(dist, output), 'utf8');
const decode = (value) => value.replaceAll('&amp;', '&');
const titleOf = (html) => decode(html.match(/<title>([\s\S]*?)<\/title>/)[1]);
const metaOf = (html, attr, name) =>
  decode(html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`, 'i'))[1]);

const expectations = [
  // 2026-11-30: rates exclude GST, so titles quote the GST-inclusive small-truck rate (S2, S5).
  ['removalists-toorak-gardens/index.html', 'Toorak Gardens Removalists | From $71.50/30 Min inc GST'],
  ['removalists-adelaide-prices/index.html', 'Removalists Adelaide Prices | From $71.50/30min inc GST | ZQ'],
  // 2026-11-30 (S6): no grand-piano promise; piano moves are assessed case by case.
  ['services/piano-movers-adelaide/index.html', 'Piano Movers Adelaide | Assessed Case by Case | ZQ'],
];

for (const [output, expectedTitle] of expectations) {
  test(`CTR title for ${output} is set, fits a SERP and matches social titles`, () => {
    const html = read(output);
    const title = titleOf(html);
    assert.equal(title, expectedTitle);
    assert.ok(title.length <= 60, `title is ${title.length} chars: ${title}`);
    assert.equal(metaOf(html, 'property', 'og:title'), expectedTitle);
    assert.equal(metaOf(html, 'name', 'twitter:title'), expectedTitle);
  });
}

test('published rates quoted in CTR titles stay within the verified published rate set', () => {
  for (const [output, title] of expectations) {
    for (const price of title.match(/\$\d+(?:\.\d{2})?/g) || []) {
      assert.ok(publishedPrices.includes(price), `${output} quotes unverified price ${price}`);
    }
  }
});
