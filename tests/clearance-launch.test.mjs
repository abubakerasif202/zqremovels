import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceBuildMode, approvedClearanceRelease } from '../lib/clearance/activation.server.mjs';
import { clearanceReleasePages, clearanceNavigation, renderClearanceHome, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';

const evidence = { serviceScope: true, publicRelease: true, indexableRoutes: true, durableAdmission: true, customerMail: true, staffMail: true };
const env = {
  VERCEL: '1', VERCEL_ENV: 'production',
  ZQ_CLEARANCE_PUBLIC_PAGES: '1', ZQ_CLEARANCE_INDEXING: '1',
  ZQ_CLEARANCE_LIVE_ENQUIRIES: '1', ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '1',
  ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS: '1',
};

test('publication requires reviewed evidence and the approved intake and delivery flags', () => {
  // The reviewed pilot records exactly these five proofs.
  assert.deepEqual(approvedClearanceRelease, {
    serviceScope: true, publicRelease: true, indexableRoutes: true, durableAdmission: true, customerMail: true, staffMail: true,
  });
  // Indexing is approved, and the release also runs with it switched off.
  assert.equal(clearanceBuildMode(env), 'live');
  const pilot = { ...env, ZQ_CLEARANCE_INDEXING: '' };
  assert.equal(clearanceBuildMode(pilot), 'live');
  assert.equal(clearanceBuildMode({ VERCEL: '1', VERCEL_ENV: 'production' }), 'off');
  for (const flag of ['PUBLIC_PRICING', 'ESTIMATOR', 'PRIVATE_PHOTOS', 'ANALYTICS']) {
    assert.equal(clearanceBuildMode({ ...pilot, ['ZQ_CLEARANCE_' + flag]: '1' }), 'off');
  }
  assert.equal(clearanceBuildMode({ ...env, ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '' }, { evidence }), 'off');
  assert.equal(clearanceBuildMode({ ...env, VERCEL_ENV: 'preview' }, { evidence }), 'off');
  assert.equal(clearanceBuildMode(env, { evidence }), 'live');
  assert.equal(clearanceBuildMode({ ...env, ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'preview' }, { evidence }), 'hosted-review');
});

test('every published clearance page is indexable only when indexing is on, and its links reach published routes', () => {
  const pages = clearanceReleasePages(true);
  assert.equal(pages.length, 10);
  assert.equal(pages.filter(page => page.robots === 'index,follow').length, 10);
  assert.equal(clearanceReleasePages(false).filter(page => page.robots === 'index,follow').length, 0);
  assert.ok(pages.every(page => page.jsonLd.length > 0));
  const quotePage = pages.find(page => page.output.startsWith('get-clearance-quote/'));
  const source = readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8');
  const published = renderClearanceShell(source, quotePage);
  assert.doesNotMatch(published, /data-clearance-preview|Preview only|does not send enquiries/);
  assert.match(published, /data-clearance-enquiry data-clearance-live method="post"/);
  assert.match(renderClearanceShell(source, { ...quotePage, clearanceLive: false }), /Preview only/);
  // The published page has no preview paragraph, so the script must not require one.
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /\[data-clearance-preview\]'\)\./);
  const routes = new Set(pages.map(page => '/' + page.output.replace(/index\.html$/, '')));
  for (const page of pages) {
    for (const [, href] of (page.contentHtml || '').matchAll(/href="(\/[a-z-]+\/)[^"]*"/g)) {
      assert.ok(routes.has(href), href);
    }
    assert.doesNotMatch(JSON.stringify(page.jsonLd), /priceRange|priceCurrency|aggregateRating|www\.zqremovals/);
  }
  assert.ok(pages.find(page => page.output === 'house-clearance-adelaide/index.html').jsonLd.map(JSON.parse).some(block => block['@type'] === 'Service'));
  for (const [, href] of clearanceNavigation) assert.ok(routes.has(href.split('#')[0]), href);
  assert.match(renderClearanceHome('local-review'), /clearance-launch-title/);
  assert.equal(renderClearanceHome('off'), '');
  assert.doesNotMatch(renderClearanceHome('live'), /<h1\b|data-lead-event/);
});

test('the project gallery exposes only approved local photo pairs and renders no empty section', async () => {
  const { renderClearanceGallery } = await import('../site-src/data/clearance-pages.mjs');
  const pair = {
    slug: 'house-clearance-adelaide', approved: true, label: 'Owner-approved example',
    before: '/clearance-projects/approved-before.webp', beforeAlt: 'Contents in agreed clearance area',
    after: '/clearance-projects/approved-after.webp', afterAlt: 'Agreed clearance area after collection',
  };
  assert.equal(renderClearanceGallery(pair.slug), '');
  assert.equal(renderClearanceGallery(pair.slug, [{ ...pair, approved: false }]), '');
  assert.equal(renderClearanceGallery(pair.slug, [{ ...pair, after: 'https://example.test/image.webp' }]), '');
  const markup = renderClearanceGallery(pair.slug, [pair]);
  assert.match(markup, /Before clearance/);
  assert.match(markup, /After clearance/);
  assert.match(markup, /loading="lazy"/);
});
