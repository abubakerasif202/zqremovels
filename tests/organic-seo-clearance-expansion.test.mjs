import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parse, TEXT_NODE, ELEMENT_NODE } from 'ultrahtml';
import { movingRates, ratePackages, isIndividuallyAssessedPath } from '../site-src/data/business.mjs';
import { clearanceBuildMode } from '../lib/clearance/activation.server.mjs';
import { clearanceReleasePages, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';
import { web3formsFields, clearanceWeb3FormsFields, web3formsEndpoint } from '../site-src/data/web3forms.mjs';

const ORIGIN = 'https://zqremovalsadelaide.com.au';
const DIST_DIR = path.join(process.cwd(), 'site-dist');

const NEW_CLEARANCE_ROUTES = [
  '/aged-care-clearance-adelaide/',
  '/storage-unit-clearance-adelaide/',
  '/white-goods-removal-adelaide/',
  '/house-clearance-northern-suburbs-adelaide/',
  '/house-clearance-southern-suburbs-adelaide/',
  '/property-clearance-adelaide-hills/',
  '/clearance-guides/',
  '/clearance-guides/how-house-clearance-works-adelaide/',
  '/clearance-guides/house-clearance-checklist-adelaide/',
  '/clearance-guides/what-happens-to-unwanted-furniture-adelaide/',
  '/clearance-guides/what-can-and-cannot-be-cleared-adelaide/',
  '/clearance-guides/organise-deceased-estate-clearance-adelaide/',
  '/clearance-guides/prepare-property-for-sale-clearance-adelaide/',
  '/clearance-guides/rental-end-of-lease-clearance-adelaide/',
  '/clearance-guides/downsizing-checklist-adelaide-families/',
];

const PRIVATE_ADDRESS_RE = /\b\d{1,4}\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\s+(?:St|Street|Rd|Road|Ave|Avenue|Dr|Drive|Ct|Court|Pl|Place|Tce|Terrace|Cres|Crescent|Blvd|Boulevard)\b/;

function stripTags(html) {
  const skipTags = new Set(['script', 'style', 'noscript', 'template']);
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (node.type === TEXT_NODE) {
      parts.push(node.value);
      return;
    }
    if (node.type === ELEMENT_NODE && skipTags.has(String(node.name || '').toLowerCase())) {
      return;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
      if (node.type === ELEMENT_NODE) parts.push(' ');
    }
  };
  walk(parse(String(html || '')));
  return parts.join('').replace(/\s+/g, ' ').trim();
}

function walkIndexHtml(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkIndexHtml(full));
    } else if (entry.name === 'index.html') {
      results.push(full);
    }
  }
  return results;
}

test('published moving rates and GST-inclusive minimum totals match approved pricing', () => {
  assert.equal(ratePackages.small.halfHour.ex, 6500);
  assert.equal(ratePackages.small.halfHour.inc, 7150);
  assert.equal(ratePackages.small.minimum.inc, 57200);

  assert.equal(ratePackages.large2.halfHour.ex, 7500);
  assert.equal(ratePackages.large2.halfHour.inc, 8250);
  assert.equal(ratePackages.large2.minimum.inc, 66000);

  assert.equal(ratePackages.large3.halfHour.ex, 8900);
  assert.equal(ratePackages.large3.halfHour.inc, 9790);
  assert.equal(ratePackages.large3.minimum.inc, 78320);

  assert.match(movingRates.policyFull, /minimum charge of 3 hours, plus a 1-hour call-out fee/i);
  assert.equal(isIndividuallyAssessedPath('/services/piano-movers-adelaide/'), true);
});

test('clearance pricing separation keeps $140 once on pricing guide and forbids moving terms', () => {
  const pages = clearanceReleasePages(true);
  const indexable = pages.filter((p) => p.robots === 'index,follow');
  assert.equal(indexable.length, 25, 'expected 25 indexable clearance pages');

  const banned = /\b(free quote|free assessment|per hour|per 30|hourly|same-day|small truck|men and a truck)\b|we (?:remove|dispose of) (?:asbestos|hazardous)/i;

  for (const page of indexable) {
    const text = stripTags(page.contentHtml);
    const dollars = [...text.matchAll(/\$\d[\d,.]*/g)].map((m) => m[0]);
    if (page.output === 'house-clearance-prices-adelaide/index.html') {
      assert.deepEqual(dollars, ['$140'], 'pricing guide must publish only $140');
      assert.match(text, /\$140 disposal \(dump\) fee, GST included/);
    } else {
      assert.deepEqual(dollars, [], `${page.output} must not publish dollar amounts`);
    }
    assert.doesNotMatch(text, banned, `${page.output} contains forbidden phrasing`);
    assert.doesNotMatch(page.contentHtml, /\/contact-us\/#quote-form|\/house-clearance-adelaide\//i, `${page.output} contains wrong quote or redirected URL`);
  }
});

test('moving and clearance enquiry forms stay isolated with Web3Forms routing and no Ads changes', () => {
  assert.equal(web3formsEndpoint, 'https://api.web3forms.com/submit');
  const movingFields = web3formsFields('Quote request - ZQ Removals');
  const clearanceFields = clearanceWeb3FormsFields();
  const movingSubject = movingFields.find((f) => f.name === 'subject')?.value;
  const clearanceSubject = clearanceFields.find((f) => f.name === 'subject')?.value;
  assert.notEqual(movingSubject, clearanceSubject);
  assert.match(movingSubject, /Quote request/i);
  assert.match(clearanceSubject, /Clearance assessment request/i);
  assert.equal(
    movingFields.find((f) => f.name === 'access_key')?.value,
    clearanceFields.find((f) => f.name === 'access_key')?.value,
  );

  const movingForm = readFileSync('site-src/content/contact-us/index.html', 'utf8');
  const clearanceForm = readFileSync('site-src/content/clearance/quote.html', 'utf8');
  assert.match(movingForm, /action="https:\/\/api\.web3forms\.com\/submit"/);
  assert.doesNotMatch(movingForm, /\/api\/quote/);
  assert.doesNotMatch(clearanceForm, /\/api\/quote/);
  assert.match(clearanceForm, /name="authority"/);
  assert.doesNotMatch(clearanceForm, /name="(?:destination|dropoff|to_suburb|to_address)"/i);

  const quotePage = clearanceReleasePages(true).find((p) => p.output === 'get-clearance-quote/index.html');
  const renderedClearance = renderClearanceShell(clearanceForm, quotePage);
  assert.match(renderedClearance, /action="https:\/\/api\.web3forms\.com\/submit"/);
  assert.ok(renderedClearance.includes(clearanceSubject));
});

test('all 15 new clearance routes meet metadata, canonical, H1, schema, FAQ and CTA standards', () => {
  const pages = clearanceReleasePages(true);
  const byRoute = new Map(pages.map((p) => ['/' + p.output.replace(/index\.html$/, ''), p]));
  const titles = new Set();
  const descs = new Set();

  for (const route of NEW_CLEARANCE_ROUTES) {
    const page = byRoute.get(route);
    assert.ok(page, `missing clearance route ${route}`);
    assert.equal(page.robots, 'index,follow', route);
    assert.equal(page.canonical, ORIGIN + route, route);
    assert.ok(page.title.length >= 40 && page.title.length <= 60, `${route} title len ${page.title.length}`);
    assert.ok(page.description.length >= 120 && page.description.length <= 160, `${route} desc len ${page.description.length}`);
    assert.ok(!titles.has(page.title), `duplicate title on ${route}`);
    assert.ok(!descs.has(page.description), `duplicate description on ${route}`);
    titles.add(page.title);
    descs.add(page.description);

    assert.equal([...page.contentHtml.matchAll(/<h1\b/gi)].length, 1, `${route} must have 1 H1`);
    assert.ok((page.contentHtml.match(/data-clearance-faq/g) || []).length >= 2, `${route} needs >=2 FAQs`);
    assert.match(page.contentHtml, /href="\/get-clearance-quote\/(?:\?service=[a-z-]+)?"/, `${route} missing clearance quote CTA`);

    const schemas = page.jsonLd.map(JSON.parse);
    assert.ok(schemas.some((s) => s['@type'] === 'BreadcrumbList'), `${route} missing BreadcrumbList`);
    assert.ok(schemas.some((s) => (s.provider?.['@id'] || s.publisher?.['@id']) === `${ORIGIN}/#movingcompany`), `${route} missing #movingcompany ref`);
    assert.doesNotMatch(stripTags(page.contentHtml), PRIVATE_ADDRESS_RE, `${route} contains potential private street address`);
  }
});

test('built site-dist indexable pages have unique titles/descriptions, 1 H1, alt text and no private addresses', () => {
  assert.ok(existsSync(DIST_DIR), 'site-dist missing; run npm run build first');
  const titles = new Map();
  const descs = new Map();
  let indexableCount = 0;

  for (const file of walkIndexHtml(DIST_DIR)) {
    const html = readFileSync(file, 'utf8');
    if (/http-equiv="refresh"/i.test(html) || /<meta name="robots" content="[^"]*noindex/i.test(html)) continue;
    indexableCount += 1;
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');

    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
    const desc = html.match(/<meta name="description" content="([^"]*)"/i)?.[1]?.trim() || '';
    assert.ok(title, `${rel} missing title`);
    assert.ok(desc, `${rel} missing description`);
    assert.ok(!titles.has(title), `${rel} duplicates title with ${titles.get(title)}: ${title}`);
    assert.ok(!descs.has(desc), `${rel} duplicates description with ${descs.get(desc)}`);
    titles.set(title, rel);
    descs.set(desc, rel);

    const h1Count = (html.match(/<h1\b/gi) || []).length;
    assert.equal(h1Count, 1, `${rel} has ${h1Count} H1 tags`);

    for (const img of html.matchAll(/<img\b([^>]*)>/gi)) {
      assert.match(img[1], /\balt=/i, `${rel} has <img> missing alt attribute: ${img[0].slice(0, 80)}`);
    }

    const mainHtml = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] || html;
    assert.doesNotMatch(stripTags(mainHtml), PRIVATE_ADDRESS_RE, `${rel} may expose a private street address`);
  }

  assert.ok(indexableCount >= 81, `expected >=81 indexable pages, found ${indexableCount}`);
});

test('production build mode and sitemap guard prevent accidental clearance route exclusion', () => {
  const liveEnv = {
    VERCEL: '1',
    VERCEL_ENV: 'production',
    ZQ_CLEARANCE_PUBLIC_PAGES: '1',
    ZQ_CLEARANCE_INDEXING: '1',
    ZQ_CLEARANCE_LIVE_ENQUIRIES: '1',
    ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS: '1',
    ZQ_CLEARANCE_STAFF_NOTIFICATIONS: '1',
  };
  assert.equal(clearanceBuildMode(liveEnv), 'live');
  assert.equal(clearanceBuildMode({ VERCEL: '1', VERCEL_ENV: 'preview', ZQ_CLEARANCE_MODE: 'preview' }), 'hosted-review');
  assert.equal(clearanceBuildMode({}), 'off');
  assert.equal(clearanceBuildMode({}, { localReview: true }), 'local-review');

  const checkScript = readFileSync('scripts/check-production-sitemap.mjs', 'utf8');
  const requiredBlock = checkScript.match(/const required = \[([\s\S]*?)\];/)?.[1] || '';
  const requiredPaths = [...requiredBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.equal(requiredPaths.length, 106, `expected 106 required paths in check-production-sitemap.mjs, got ${requiredPaths.length}`);

  const indexableClearance = clearanceReleasePages(true)
    .filter((p) => p.robots === 'index,follow')
    .map((p) => new URL(p.canonical).pathname);
  for (const route of indexableClearance) {
    assert.ok(requiredPaths.includes(route), `production sitemap check missing indexable clearance route: ${route}`);
  }
  for (const noindexRoute of ['/get-clearance-quote/', '/clearance-restricted-items/', '/clearance-partnerships/']) {
    assert.ok(!requiredPaths.includes(noindexRoute), `production sitemap check must exclude noindex utility route: ${noindexRoute}`);
  }
});

test('indexed production build emits 106 unique sitemap URLs including all 15 new clearance routes', { skip: process.env.ZQ_CLEARANCE_INDEXING !== '1' }, () => {
  const urls = new Set();
  for (const section of ['pages', 'services', 'suburbs', 'guides']) {
    const xml = readFileSync(path.join(DIST_DIR, `sitemap-${section}.xml`), 'utf8');
    for (const match of xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) {
      const url = match[1];
      assert.ok(url.startsWith(`${ORIGIN}/`), `non-apex sitemap URL: ${url}`);
      assert.ok(!urls.has(url), `duplicate sitemap URL: ${url}`);
      urls.add(url);

      const relPath = new URL(url).pathname;
      const htmlPath = path.join(DIST_DIR, relPath === '/' ? 'index.html' : path.join(relPath.replace(/^\/|\/$/g, ''), 'index.html'));
      assert.ok(existsSync(htmlPath), `sitemap URL missing HTML: ${url}`);
      const html = readFileSync(htmlPath, 'utf8');
      assert.doesNotMatch(html, /http-equiv="refresh"|<meta name="robots" content="[^"]*noindex/i, `sitemap includes redirect/noindex: ${url}`);
    }
  }
  assert.equal(urls.size, 106, `expected 106 unique sitemap URLs, got ${urls.size}`);

  for (const route of NEW_CLEARANCE_ROUTES) {
    assert.ok(urls.has(ORIGIN + route), `missing new clearance route in sitemap: ${route}`);
    const html = readFileSync(path.join(DIST_DIR, route.replace(/^\/|\/$/g, ''), 'index.html'), 'utf8');
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.equal(schemas.filter((s) => s['@type'] === 'FAQPage').length, 1, `${route} must emit exactly 1 FAQPage schema`);
  }
});
