import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { googleReviews, movingRates } from '../site-src/data/business.mjs';
import { visibleText } from './helpers/html-text.mjs';

// Reads the generated output, so run `npm run build` first.
const dist = path.resolve('site-dist');
const decode = (value) => value.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const read = (slug) => {
  const file = path.join(dist, slug, 'index.html');
  assert.ok(fs.existsSync(file), `missing build output for ${slug || 'home'}; run npm run build`);
  return fs.readFileSync(file, 'utf8');
};
const titleOf = (html) => decode(html.match(/<title>([\s\S]*?)<\/title>/)[1]);
const descriptionOf = (html) => decode(html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i)[1]);
// visibleText is the repo's character-scanner helper (no tag-stripping regexes), so malformed end tags are handled safely.
const mainText = (html) => decode(visibleText(html.match(/<main[\s\S]*?<\/main>/)?.[0] || '')).replace(/\s+/g, ' ');

// "$71.50/30 Min inc GST": the GST-inclusive small-truck rate (the only package this rate applies to).
const shortRate = movingRates.smallTruckShort;
// Small-truck amounts: the ex-GST rate, its GST-inclusive rate and its hourly/call-out equivalent.
const SMALL_TRUCK_AMOUNT = /\$65(?![\d.])|\$71\.50|\$143(?![\d.])/;

test('the small-truck starting rate is the $65 ex GST ($71.50 inc GST) owner-confirmed package from the shared pricing source', () => {
  assert.equal(movingRates.smallTruck, '$71.50 per 30 minutes inc GST ($65 ex GST)');
  assert.match(movingRates.summary, /Small truck: \$71\.50 per 30 minutes inc GST \(\$65 ex GST\)/);
});

test('home, prices and cheap page titles lead with the starting rate and fit a SERP', () => {
  const expected = {
    '': `Removalists Adelaide | From ${shortRate} | ZQ`,
    'removalists-adelaide-prices': `Removalists Adelaide Prices | From ${shortRate.replace('/30 Min', '/30min')} | ZQ`,
    'cheap-removalists-adelaide': `Cheap Removalists Adelaide | From ${shortRate} | ZQ`,
  };
  for (const [slug, title] of Object.entries(expected)) {
    const html = read(slug);
    assert.equal(titleOf(html), title, `${slug || 'home'} title`);
    assert.ok(title.length <= 60, `${slug || 'home'} title is ${title.length} chars`);
    assert.equal(decode(html.match(/property="og:title"[^>]*content="([^"]*)"/i)[1]), title, `${slug || 'home'} og:title`);
  }
});

test('home description uses the shared review count and the small-truck rate, within snippet length', () => {
  const description = descriptionOf(read(''));
  assert.match(description, new RegExp(`rated ${Number(googleReviews.rating).toFixed(1)} from ${googleReviews.reviewCount} Google reviews`));
  assert.ok(description.includes('from $71.50 per 30 min inc GST'), description);
  assert.ok(description.length <= 160, `home description is ${description.length} chars`);
});

test('the small-truck starting rate is visible early on the relevant commercial pages', () => {
  // Maximum character offset of the first GST-inclusive "$71.50" in the visible main text, so the rate is not buried.
  const limits = {
    '': 1500,
    'removalists-adelaide': 3000,
    'removalists-adelaide-prices': 1000,
    'cheap-removalists-adelaide': 1000,
    'apartment-removalists-adelaide': 4000,
  };
  for (const [slug, limit] of Object.entries(limits)) {
    const index = mainText(read(slug)).indexOf('$71.50');
    assert.ok(index >= 0, `${slug || 'home'} does not show the $71.50 starting rate`);
    assert.ok(index <= limit, `${slug || 'home'} shows $71.50 too deep in the page (character ${index})`);
  }
});

// Denylist (owner decision 2026-11-30, S5): the small-truck rate may appear on house, furniture, suburb and other
// relevant pages, but never on interstate, piano, office or commercial pages, which are individually assessed.
test('the small-truck rate is not applied to piano, interstate, office or commercial pages', () => {
  for (const slug of [
    'services/piano-movers-adelaide',
    'interstate-removals-adelaide',
    'services/interstate-removals-adelaide',
    'adelaide-to-perth-removals',
    'office-removals-adelaide',
    'services/office-removals-adelaide',
    'office-relocation-adelaide',
  ]) {
    const html = read(slug);
    assert.doesNotMatch(mainText(html), SMALL_TRUCK_AMOUNT, `${slug} body must not advertise the small-truck rate`);
    assert.doesNotMatch(`${titleOf(html)} ${descriptionOf(html)}`, SMALL_TRUCK_AMOUNT, `${slug} metadata must not advertise the small-truck rate`);
  }
});

test('house and furniture pages may now show the small-truck rate with all three packages', () => {
  for (const slug of ['house-removals-adelaide', 'furniture-removalists-adelaide']) {
    const text = mainText(read(slug));
    for (const rate of [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck]) {
      assert.ok(text.includes(rate), `${slug} is missing ${rate}`);
    }
  }
});

test('the homepage lists all three packages and discloses the hourly minimum and call-out', () => {
  const text = mainText(read(''));
  for (const rate of [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck]) {
    assert.ok(text.includes(rate), `home is missing ${rate}`);
  }
  assert.ok(text.includes(movingRates.policyCompact), 'home is missing the compact policy');
  assert.ok(text.includes(movingRates.policyFull), 'home is missing the full hourly policy');
});
