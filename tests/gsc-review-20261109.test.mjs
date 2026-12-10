import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGeneratedPages } from '../site-src/data/seo-v4.mjs';

const pages = new Map(getGeneratedPages().map(page => [page.output, page]));
const page = route => pages.get(route + '/index.html');

test('pricing distinguishes published truck packages without inventing a small-truck crew', () => {
  const prices = page('removalists-adelaide-prices');
  // Rates exclude GST: each cell leads with the GST-inclusive amount and labels the ex-GST amount.
  assert.match(prices.contentHtml, /Small truck[\s\S]*?\$71\.50 inc GST \(\$65 ex GST\)[\s\S]*?\$143 inc GST \(\$130 ex GST\)/);
  assert.match(prices.contentHtml, /Crew confirmed with your quote/);
  assert.match(prices.contentHtml, /Large truck[\s\S]*?\$82\.50 inc GST \(\$75 ex GST\)[\s\S]*?\$165 inc GST \(\$150 ex GST\)/);
  assert.match(prices.contentHtml, /\$97\.90 inc GST \(\$89 ex GST\)[\s\S]*?\$195\.80 inc GST \(\$178 ex GST\)/);
  assert.match(prices.contentHtml, /Hypothetical examples/);
  assert.match(prices.contentHtml, /3-hour minimum \+ 1-hour call-out fee|minimum charge of 3 hours, plus a 1-hour call-out fee/);
  assert.match(prices.description, /small truck/i);
});

test('Pennington adds address-level quote guidance and preserves sourced local context', () => {
  const html = page('removalists-pennington').contentHtml;
  assert.match(html, /City of Charles Sturt/);
  assert.match(html, /2021 Census/);
  assert.match(html, /loading restrictions/);
  assert.match(html, /photos of the carry path at both addresses/);
  assert.match(html, /stairs, landings and narrow turns/);
  assert.match(html, /house, unit or apartment/);
  assert.match(html, /href="\/contact-us\/[^"]*"/);
  assert.match(page('removalists-pennington').robots, /(?:^|,)index,follow(?:,|$)/);
  assert.doesNotMatch(page('removalists-pennington').robots, /noindex/);
});

test('Port Adelaide offers a contextual Pennington planning link', () => {
  assert.match(page('removalists-port-adelaide').contentHtml, /Pennington pickup or delivery/);
  assert.match(page('removalists-port-adelaide').contentHtml, /href="\/removalists-pennington\/"/);
});

// Owner decision 2026-11-30 (S6): piano moves are assessed case by case, so the page no longer prices them from the
// large-truck crew rates and makes no acceptance, grand-piano, equipment or fixed-price promise.
test('piano pricing is assessed case by case and retains booking assessment', () => {
  const html = page('services/piano-movers-adelaide').contentHtml;
  assert.match(html, /Every piano move is assessed case by case/);
  assert.match(html, /piano type, dimensions and approximate weight, pickup and delivery access, stairs, doorway clearances, lifts, the equipment needed, handling complexity and the availability of suitable movers/);
  assert.match(html, /there is no fixed piano price/i);
  assert.match(html, /whether the move can be accepted before you book/);
  assert.match(html, /own piano technician/);
  assert.doesNotMatch(html, /\$\d/);
  assert.doesNotMatch(html, /strapped to a solid board|walk it rather than roll it/);
});

test('same-day scope review does not promise instant confirmation', () => {
  const html = page('same-day-removalists-adelaide').contentHtml;
  assert.doesNotMatch(html, /review your access and inventory details instantly/);
  assert.match(html, /Availability depends on our current schedule/);
});

test('office handoff separates transport and IT restart responsibilities', () => {
  const html = readFileSync('site-src/content/office-removals-adelaide/index.html', 'utf8');
  assert.match(html, /Your IT team handles shutdown, backups and reconnection/);
  assert.match(html, /restart order/);
  assert.match(html, /lift|dock/);
});

test('guide consolidation destination gives practical timing and stair preparation without duration promises', () => {
  const html = readFileSync('site-src/content/adelaide-moving-guides/index.html', 'utf8');
  assert.match(html, /How long will the move take, and what if there are stairs/);
  assert.match(html, /number of stair flights/);
  assert.match(html, /not a guaranteed completion time/);
  assert.match(html, /href="\/furniture-removalists-adelaide\/"/);
});
