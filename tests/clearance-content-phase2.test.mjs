import test from 'node:test';
import assert from 'node:assert/strict';
import { clearancePreviewPages, clearanceQuickAction, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';

const preview = { ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'preview' };
const pages = clearancePreviewPages(preview);
const get = (slug) => pages.find(page => page.output === `${slug}/index.html`);
const cardLinks = (page) => [...page.contentHtml.matchAll(/<article class="zqh-service-card clearance-card">(?:(?!<\/article>)[\s\S])*?<h3><a href="([^"]+)"/g)].map(match => match[1]);

test('retains existing noindex routes and gives service pages distinct useful metadata and FAQs', () => {
  assert.equal(pages.length, 28);
  assert.ok(pages.every(page => page.robots === 'noindex,nofollow'));
  const targets = [
    ['deceased-estate-clearance-adelaide', /executors, families and lawyers/i, /Can an interstate executor/],
    ['downsizing-services-adelaide', /downsizing assistance and clearance/i, /Do I need a complete inventory/],
    ['aged-care-clearance-adelaide', /aged care and retirement village/i, /Should personal furniture move/],
    ['furniture-disposal-adelaide', /unwanted furniture/i, /Do I need to move furniture outside/],
    ['white-goods-removal-adelaide', /white goods removal/i, /recycle unwanted fridges/],
    ['garage-clearance-adelaide', /garage and shed/i, /What can stay in the garage/],
    ['storage-unit-clearance-adelaide', /self-storage unit clearance/i, /keep some boxes/],
    ['rental-property-clearance-adelaide', /rental property contents clearance/i, /Can cleaning be included/],
    ['commercial-clearance-adelaide', /office and commercial clear-outs/i, /Can an office clear-out be staged/],
    ['rubbish-removal-adelaide', /household rubbish and junk removal/i, /Is this a skip bin or council collection/],
    ['pre-sale-property-clearance-adelaide', /photography and inspections/i, /What should stay for staging/],
  ];
  for (const [slug, description, faq] of targets) {
    const page = get(slug);
    assert.match(page.description, description, slug);
    assert.match(page.contentHtml, faq, slug);
    assert.match(page.contentHtml, /Assessment before a fixed price/, slug);
  }
});

test('relates only useful alternatives and routes deceased estate cost intent to one pricing guide', () => {
  const estate = get('deceased-estate-clearance-adelaide');
  assert.deepEqual(cardLinks(estate), [
    '/downsizing-services-adelaide/',
    '/aged-care-clearance-adelaide/',
    '/pre-sale-property-clearance-adelaide/',
    '/clearance-partnerships/',
  ]);
  assert.match(estate.contentHtml, /href="\/house-clearance-prices-adelaide\/#estate-clearance-cost"/);
  const pricing = get('house-clearance-prices-adelaide');
  assert.match(pricing.contentHtml, /id="estate-clearance-cost"/);
  assert.match(pricing.contentHtml, /total payable including applicable GST/);
  // Owner decision 2026-12-18: only the $140 disposal fee is published here.
  assert.doesNotMatch(pricing.contentHtml.replace(/\$140 disposal \(dump\) fee/g, ''), /\$\s*\d|per hour/i);
});

test('uses the existing preview routes for privacy-conscious professional referrals', () => {
  const html = get('clearance-partnerships').contentHtml;
  for (const segment of [/real estate agents/i, /estate solicitors/i, /executors/i, /property managers/i, /retirement villages/i, /aged care facilities/i, /professional organisers/i, /auction houses/i]) {
    assert.match(html, segment);
  }
  assert.match(html, /partner intake is not open/i);
  assert.match(html, /do not share household photos, keys or private documents/i);
  assert.match(html, /href="\/get-clearance-quote\/\?intent=partner"[^>]*>View the referral walkthrough/);
});

test('keeps ZQ branding and uses the consolidated house clearance heading', () => {
  const hub = get('property-clearance-adelaide');
  const html = renderClearanceShell(hub.contentHtml, hub);
  assert.match(html, /class="zqh clearance-main"/);
  assert.match(html, /<h1>House Clearance Adelaide<\/h1>/);
  assert.doesNotMatch(html, /clearance-plan\.svg/);
  assert.match(html, /href="\/clearance-partnerships\/"[^>]*>Partner referrals/);
});

test('mobile shortcuts preserve referral intent and leave the walkthrough controls unobstructed', () => {
  assert.deepEqual(clearanceQuickAction(get('property-clearance-adelaide')), {
    href: '/get-clearance-quote/', label: 'Enquiry walkthrough',
  });
  assert.deepEqual(clearanceQuickAction(get('clearance-partnerships')), {
    href: '/get-clearance-quote/?intent=partner', label: 'Referral walkthrough',
  });
  assert.equal(clearanceQuickAction(get('get-clearance-quote')), undefined);
});
