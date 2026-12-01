import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceBuildMode, approvedClearanceRelease } from '../lib/clearance/activation.server.mjs';
import { clearanceReleasePages, clearanceNavigation, renderClearanceHome } from '../site-src/data/clearance-pages.mjs';

const evidence = { serviceScope: true, publicRelease: true, indexableRoutes: true, durableAdmission: true, customerMail: true, staffMail: true };
const env = {
  VERCEL: '1', VERCEL_ENV: 'production',
  ZQ_CLEARANCE_PUBLIC_PAGES: '1', ZQ_CLEARANCE_INDEXING: '1',
  ZQ_CLEARANCE_LIVE_ENQUIRIES: '1', ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '1',
  ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS: '1',
};

test('publication requires reviewed evidence and the approved intake and delivery flags', () => {
  assert.deepEqual(approvedClearanceRelease, {});
  assert.equal(clearanceBuildMode(env), 'off');
  assert.equal(clearanceBuildMode({ ...env, ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '' }, { evidence }), 'off');
  assert.equal(clearanceBuildMode({ ...env, VERCEL_ENV: 'preview' }, { evidence }), 'off');
  assert.equal(clearanceBuildMode(env, { evidence }), 'live');
  assert.equal(clearanceBuildMode({ ...env, ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'preview' }, { evidence }), 'hosted-review');
});

test('the first approved index set is explicit and its public links reach published routes', () => {
  const pages = clearanceReleasePages(true);
  assert.equal(pages.length, 10);
  assert.equal(pages.filter(page => page.robots === 'index,follow').length, 7);
  assert.equal(clearanceReleasePages(false).filter(page => page.robots === 'index,follow').length, 0);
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
