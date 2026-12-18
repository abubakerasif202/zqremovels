import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

// Owner decision 2026-12-18: every clearance job carries a $140 disposal (dump) fee, GST included.
// It is published on the clearance pricing page only; other copy stays price-free.
const pages = clearanceReleasePages(true);
const page = slug => pages.find(entry => entry.output === `${slug}/index.html`);
const text = entry => (entry.contentHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('clearance pricing page states the $140 disposal fee applies to every job and includes GST', () => {
  const body = text(page('house-clearance-prices-adelaide'));
  assert.match(body, /\$140 disposal \(dump\) fee/);
  assert.match(body, /every clearance job/i);
  assert.match(body, /\$140[^.]{0,80}GST included|GST included[^.]{0,80}\$140/i);
});

test('disposal fee wording makes no tip-free, waiver or total-price claim', () => {
  const body = text(page('house-clearance-prices-adelaide'));
  assert.doesNotMatch(body, /waive|free disposal|disposal (?:is )?included in|no disposal fee|tip fees? (?:included|free)/i);
  assert.doesNotMatch(body, /total (?:of|price of) \$/i);
});

test('the dump fee is published on the pricing page only', () => {
  for (const entry of pages) {
    if (entry.output === 'house-clearance-prices-adelaide/index.html') continue;
    assert.doesNotMatch(text(entry), /\$\s*\d/, entry.output);
  }
});

test('the clearance hub and pricing page link to the estate page with a descriptive anchor', () => {
  for (const slug of ['property-clearance-adelaide', 'house-clearance-prices-adelaide']) {
    const html = page(slug).contentHtml;
    assert.match(html, /<a [^>]*href="\/deceased-estate-clearance-adelaide\/(?:#[^"]*)?"[^>]*>[^<]*estate clearance[^<]*<\/a>/i, slug);
  }
});
