import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

// Owner-confirmed (Dec 2026): ZQ donates usable items at no extra cost and offers
// property cleaning and storage. ZQ does not buy or sell belongings.
const pages = clearanceReleasePages(true);
const page = (slug) => pages.find(entry => entry.output === `${slug}/index.html`);
const text = (entry) => (entry.contentHtml || '').replace(/<[^>]+>/g, ' ');

test('hub presents donation, cleaning and storage as part of the clearance offer', () => {
  const hub = page('property-clearance-adelaide');
  assert.match(hub.description, /house clearance in Adelaide/i);
  assert.match(hub.description, /assessed quote/i);
  assert.ok(hub.description.length <= 160, 'meta description too long');
  const body = text(hub);
  assert.match(body, /Clear, donate, clean and store/);
  assert.match(body, /donated to local charities at no extra cost/);
  assert.match(body, /Short-term storage is available/);
  assert.match(body, /does not buy or sell belongings/);
});

test('launched pages no longer say cleaning must be arranged elsewhere', () => {
  for (const entry of pages) {
    assert.doesNotMatch(text(entry), /Cleaning, repairs and any other handover work must be arranged separately/);
    assert.doesNotMatch(text(entry), /A donation or resale credit is not guaranteed/);
  }
});

test('deceased estate page covers clean-up, donation and storage', () => {
  const body = text(page('deceased-estate-clearance-adelaide'));
  assert.match(body, /Deceased estate clean-up, donation and storage/);
  assert.match(body, /short-term storage/);
});

test('copy makes no price, tip-fee or named-charity claims for the new services', () => {
  for (const entry of pages) {
    const body = text(entry);
    // Owner decision 2026-12-18: the $140 disposal fee is published on the pricing page only.
    const priceCheckedBody = entry.output === 'house-clearance-prices-adelaide/index.html'
      ? body.replace(/\$140 disposal \(dump\) fee/g, '')
      : body;
    assert.doesNotMatch(priceCheckedBody, /\$\s*\d/);
    assert.doesNotMatch(body, /tip fees? (?:included|free)|bond[- ]back guarantee|Vinnies|Salvos|Salvation Army/i);
  }
});
