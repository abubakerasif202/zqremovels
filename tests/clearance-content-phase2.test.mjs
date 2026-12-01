import test from 'node:test';
import assert from 'node:assert/strict';
import { clearancePreviewPages, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';

const preview = { ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'preview' };
const pages = clearancePreviewPages(preview);
const get = (slug) => pages.find(page => page.output === `${slug}/index.html`);
const cardLinks = (page) => [...page.contentHtml.matchAll(/<article class="clearance-card">(?:(?!<\/article>)[\s\S])*?<h3><a href="([^"]+)"/g)].map(match => match[1]);

test('retains existing noindex routes and gives service pages distinct useful metadata and FAQs', () => {
  assert.equal(pages.length, 14);
  assert.ok(pages.every(page => page.robots === 'noindex,nofollow'));
  const targets = [
    ['house-clearance-adelaide', /full or partial/i, /What if only one room needs clearing/],
    ['deceased-estate-clearance-adelaide', /executors and families/i, /Can an interstate executor/],
    ['downsizing-services-adelaide', /senior downsizing/i, /Do I need a complete inventory/],
    ['furniture-disposal-adelaide', /unwanted furniture/i, /Do I need to move furniture outside/],
    ['garage-clearance-adelaide', /garage and shed/i, /What can stay in the garage/],
    ['rental-property-clearance-adelaide', /rental handover/i, /Are cleaning or repairs included/],
    ['commercial-clearance-adelaide', /office clear-out/i, /Can an office clear-out be staged/],
    ['rubbish-removal-adelaide', /household rubbish/i, /Is this a skip bin or council collection/],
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
  assert.deepEqual(cardLinks(get('house-clearance-adelaide')), ['/deceased-estate-clearance-adelaide/', '/pre-sale-property-clearance-adelaide/', '/furniture-disposal-adelaide/']);
  const estate = get('deceased-estate-clearance-adelaide');
  assert.deepEqual(cardLinks(estate), ['/house-clearance-adelaide/', '/downsizing-services-adelaide/', '/clearance-partnerships/']);
  assert.match(estate.contentHtml, /href="\/house-clearance-prices-adelaide\/#estate-clearance-cost"/);
  const pricing = get('house-clearance-prices-adelaide');
  assert.match(pricing.contentHtml, /id="estate-clearance-cost"/);
  assert.match(pricing.contentHtml, /total payable including applicable GST/);
  assert.doesNotMatch(pricing.contentHtml, /\$\s*\d|per hour/i);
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

test('keeps ZQ branding and separates the labelled illustration from customer proof', () => {
  const hub = get('property-clearance-adelaide');
  const html = renderClearanceShell(hub.contentHtml, hub);
  assert.match(html, /ZQ Property Clearance/);
  assert.match(html, /<h1>Property clearance in Adelaide<\/h1>/);
  assert.match(html, /Professional house &amp; deceased estate clearances/);
  assert.match(html, /Illustrative floor plan\. Not a ZQ project\./);
  assert.match(html, /href="\/clearance-partnerships\/"[^>]*>Partner referrals/);
});

test('mobile shortcuts preserve referral intent and leave the walkthrough controls unobstructed', () => {
  const actions = (slug) => {
    const page = get(slug);
    return renderClearanceShell('', page).match(/aria-label="Quick actions">([^]*?)<\/div>/)?.[1];
  };

  assert.match(actions('property-clearance-adelaide'), /href="\/get-clearance-quote\/">Enquiry walkthrough/);
  assert.match(actions('clearance-partnerships'), /href="\/get-clearance-quote\/\?intent=partner">Referral walkthrough/);
  assert.equal(actions('get-clearance-quote'), undefined);
});
