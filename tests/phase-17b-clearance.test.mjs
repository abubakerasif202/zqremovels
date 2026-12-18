import test from 'node:test';
import assert from 'node:assert/strict';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const pages = new Map(clearanceReleasePages(true).map(page => [page.output.split('/')[0], page]));

test('clearance brief links to indexed specialist guidance, not a preselected full clearance', () => {
  const hub = pages.get('property-clearance-adelaide').contentHtml;
  assert.match(hub, /id="clearance-brief"/);
  assert.match(hub, /one line per space/);
  assert.match(hub, /href="\/deceased-estate-clearance-adelaide\/">how to separate keepsakes/);
  assert.equal(pages.get('deceased-estate-clearance-adelaide').robots, 'index,follow');
  assert.doesNotMatch(hub, /\?service=full\b/);
  assert.match(pages.get('get-clearance-quote').robots, /^noindex/);
});

test('handover guidance distinguishes retained items, relocation and assessed disposal', () => {
  assert.match(pages.get('rental-property-clearance-adelaide').contentHtml, /Return keys and access fobs/);
  assert.match(pages.get('deceased-estate-clearance-adelaide').contentHtml, /leave it out of the quote/);
  assert.match(pages.get('commercial-clearance-adelaide').contentHtml, /href="\/adelaide-moving-guides\/office-relocation-checklist-adelaide\/"/);
  const pricing = pages.get('house-clearance-prices-adelaide').contentHtml;
  assert.match(pricing, /disposal fee alone is not the total clearance price/);
  // Owner decision 2026-12-18: only the $140 disposal fee is published here.
  assert.doesNotMatch(pricing.replace(/\$140 disposal \(dump\) fee/g, ''), /\$\s*\d|per hour/i);
});
