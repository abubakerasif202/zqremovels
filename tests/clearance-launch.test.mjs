import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceBuildMode, approvedClearanceRelease } from '../lib/clearance/activation.server.mjs';
import { clearanceReleasePages, clearanceNavigation, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';
import { clearanceLinkTargets } from './helpers/clearance-routes.mjs';

const evidence = { serviceScope: true, publicRelease: true, indexableRoutes: true, durableAdmission: true, customerMail: true, staffMail: true };
const env = {
  VERCEL: '1', VERCEL_ENV: 'production',
  ZQ_CLEARANCE_PUBLIC_PAGES: '1', ZQ_CLEARANCE_INDEXING: '1',
  ZQ_CLEARANCE_LIVE_ENQUIRIES: '1', ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '1',
  ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS: '1',
};

for (const reviewEnvironment of [
  { ZQ_CLEARANCE_MODE: 'preview', VERCEL_GIT_COMMIT_REF: '' },
  { ZQ_CLEARANCE_MODE: '', VERCEL_GIT_COMMIT_REF: 'feat/phase-14-clearance-seo-homepage' },
]) {
  test(`hosted review moving quotes cannot submit (${reviewEnvironment.ZQ_CLEARANCE_MODE ? 'configured' : 'first push'})`, () => {
    execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import { readFileSync } from 'node:fs';
    import quote from './api/quote.js';
    import aiLead from './api/ai-lead.js';
    // Match the generator's Astro import path without writing build output.
    process.argv.push('astro-test');
    const { pages, transformContent } = await import('./scripts/build-site.mjs');
    {
      const home = pages.find(entry => entry.output === 'index.html');
      const html = transformContent(readFileSync('./site-src/content/index.html', 'utf8'), home);
      assert.doesNotMatch(html, /data-quote-form|api\\\\.web3forms\\\\.com|name="access_key"/i);
    }
    for (const output of ['contact-us/index.html', 'removalists-andrews-farm/index.html']) {
      const page = pages.find(entry => entry.output === output);
      assert.equal(page.robots, 'noindex,nofollow');
      const html = transformContent(readFileSync('./site-src/content/' + output, 'utf8'), page);
      assert.match(html, /<div[^>]+id="quote-form"/);
      assert.match(html, /Moving quote preview — online enquiries are not sent/);
      assert.match(html, /<fieldset disabled><legend>Moving quote form preview/);
      assert.doesNotMatch(html, /<form|api\\.web3forms\\.com|name="access_key"/i);
    }
    for (const handler of [quote, aiLead]) {
      const response = {
        status(code) { this.statusCode = code; return this; },
        setHeader() {},
        end(body) { this.body = JSON.parse(body); },
        json(body) { this.body = body; },
      };
      await handler({ method: 'POST' }, response);
      assert.equal(response.statusCode, 403);
      assert.equal(response.body.success, false);
    }
    `], { env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'preview', ...reviewEnvironment } });
  });
}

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
  assert.equal(pages.length, 28);
  const utilities = ['clearance-restricted-items', 'clearance-partnerships', 'get-clearance-quote'];
  assert.deepEqual(pages.filter(page => page.robots === 'noindex,follow').map(page => page.output),
    utilities.map(slug => `${slug}/index.html`));
  const indexable = pages.filter(page => page.robots === 'index,follow');
  assert.equal(indexable.length, 25);
  assert.equal(clearanceReleasePages(false).filter(page => page.robots === 'index,follow').length, 0);
  assert.ok(indexable.every(page => page.jsonLd.length > 0));
  assert.ok(pages.filter(page => page.robots === 'noindex,follow').every(page => page.jsonLd.length === 0));
  const quotePage = pages.find(page => page.output.startsWith('get-clearance-quote/'));
  const source = readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8');
  const published = renderClearanceShell(source, quotePage);
  assert.doesNotMatch(published, /data-clearance-preview|Preview only|does not send enquiries/);
  assert.match(published, /data-clearance-enquiry method="post" action="https:\/\/api\.web3forms\.com\/submit"/);
  for (const field of ['access_key', 'subject', 'redirect']) {
    assert.ok(published.includes(`name="${field}"`), field);
  }
  assert.doesNotMatch(published, /data-clearance-submit disabled|disabled data-clearance-private/);
  const preview = renderClearanceShell(source, { ...quotePage, clearanceLive: false });
  assert.match(preview, /Preview only/);
  assert.doesNotMatch(preview, /api\.web3forms\.com|name="access_key"/);
  // The published page has no preview paragraph, so the script must not require one.
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /\[data-clearance-preview\]'\)\./);
  const routes = clearanceLinkTargets(pages);
  for (const page of pages) {
    for (const [, href] of (page.contentHtml || '').matchAll(/href="(\/[^"#?]+)(?:[#?][^"]*)?"/g)) {
      assert.ok(routes.has(href), href);
    }
    assert.doesNotMatch(JSON.stringify(page.jsonLd), /priceRange|priceCurrency|aggregateRating|www\.zqremovals/);
  }
  assert.ok(pages.find(page => page.output === 'property-clearance-adelaide/index.html').jsonLd.map(JSON.parse).some(block => block['@type'] === 'Service'));
  for (const [, href] of clearanceNavigation) assert.ok(routes.has(href.split('#')[0]), href);
});

test('the four approved services have distinct metadata and exactly one Service and BreadcrumbList', () => {
  const pages = clearanceReleasePages(true);
  const routes = [
    ['rubbish-removal-adelaide', /rubbish and junk removal adelaide/i],
    ['rental-property-clearance-adelaide', /rental property clearance adelaide/i],
    ['commercial-clearance-adelaide', /commercial clearance adelaide/i],
    ['pre-sale-property-clearance-adelaide', /presale property clearance adelaide/i],
  ];
  const hub = pages.find(page => page.output === 'property-clearance-adelaide/index.html');
  for (const [slug, keyword] of routes) {
    const href = `/${slug}/`;
    const entry = pages.find(page => page.output === `${slug}/index.html`);
    assert.equal(entry.robots, 'index,follow');
    assert.equal(entry.canonical, 'https://zqremovalsadelaide.com.au' + href);
    assert.match(entry.title, keyword);
    assert.match(entry.title, / \| ZQ Property Clearance$/);
    assert.ok(entry.title.length < 60, entry.title);
    assert.ok(entry.description.length >= 120 && entry.description.length <= 160, entry.description);
    assert.equal(pages.filter(page => page.title === entry.title).length, 1);
    assert.equal(pages.filter(page => page.description === entry.description).length, 1);
    const schema = entry.jsonLd.map(JSON.parse);
    assert.deepEqual(schema.map(block => block['@type']), ['Service', 'BreadcrumbList']);
    assert.equal(schema[0].url, entry.canonical);
    assert.deepEqual(schema[1].itemListElement.map(item => item.item), ['https://zqremovalsadelaide.com.au/', hub.canonical, entry.canonical]);
    assert.ok(hub.contentHtml.includes(`href="${href}"`));
    assert.ok(clearanceNavigation.some(([, destination]) => destination === href));
    assert.ok(pages.some(page => page !== entry && page !== hub && page.clearanceService && page.contentHtml.includes(`href="${href}"`)));
    assert.match(entry.contentHtml, /cleaning and storage are optional add-ons listed in the written quote/i);
    assert.match(entry.contentHtml, /with your permission, we donate usable items to local charities at no extra cost if the charity accepts them/i);
  }
});

test('the project gallery exposes only approved local photo pairs and renders no empty section', async () => {
  const { renderClearanceGallery } = await import('../site-src/data/clearance-pages.mjs');
  const pair = {
    slug: 'property-clearance-adelaide', approved: true, label: 'Owner-approved example',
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

test('clearance and moving share one provider key and keep their own subjects', async () => {
  const { web3formsFields, clearanceWeb3FormsFields } = await import('../site-src/data/web3forms.mjs');
  const moving = web3formsFields('Quote request - ZQ Removals');
  const clearance = clearanceWeb3FormsFields();
  assert.deepEqual(clearance.map(field => field.name), moving.map(field => field.name));
  assert.equal(clearance[0].value, moving[0].value);
  assert.equal(moving.find(field => field.name === 'subject').value, 'Quote request - ZQ Removals');
  assert.equal(clearance.find(field => field.name === 'subject').value, 'Clearance assessment request - ZQ Removals');
});

test('furniture disposal distinguishes unwanted couches from furniture delivery', () => {
  const disposal = clearanceReleasePages(true).find(page => page.output === 'furniture-disposal-adelaide/index.html');
  assert.ok(disposal);
  assert.match(disposal.contentHtml, /<h2[^>]*>Old couch or lounge disposal<\/h2>/);
  assert.match(disposal.contentHtml, /href="\/furniture-removalists-adelaide\/"[^>]*>furniture pickup and delivery<\/a>/);
});
