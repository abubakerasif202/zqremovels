import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeneratedPages } from '../site-src/data/seo-v4.mjs';
import { ratePackages } from '../site-src/data/business.mjs';
import { calculateMovingEstimate, formatMoney } from '../site-src/data/pricing-math.mjs';

const pages = new Map(getGeneratedPages().map(page => [page.output, page.contentHtml]));

test('three-bedroom illustration includes one call-out and compares the extra carry time', () => {
  const html = pages.get('removalists-adelaide-prices/index.html');
  assert.match(html, /Suppose a large truck with two movers.*five-hour rows above/);
  for (const requestedHours of [4.5, 5]) {
    const { total } = calculateMovingEstimate({ requestedHours, ratePerHalfHour: ratePackages.large2.halfHour.ex });
    const example = html.split(`data-requested-hours="${requestedHours}"`)[1].split("</tr>")[0];
    assert.ok(example.includes(`${formatMoney(total.inc)} inc GST (${formatMoney(total.ex)} ex GST + ${formatMoney(total.gst)} GST)`));
  }
  assert.match(html, /href="\/#calculator">furniture volume and truck size calculator/);
});

test('northern suburb access advice distinguishes handover, shared access and timed parking', () => {
  assert.match(pages.get('removalists-munno-para/index.html'), /builder will hand over the keys/);
  assert.match(pages.get('removalists-elizabeth/index.html'), /open the shared gate/);
  assert.match(pages.get('removalists-salisbury/index.html'), /time limit on the bay/);
});
