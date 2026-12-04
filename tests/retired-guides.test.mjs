import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeneratedPages } from '../site-src/data/seo-v4.mjs';
import { readVercelConfig } from './helpers/vercel-config.mjs';

const root = process.cwd();
const distDir = path.join(root, 'site-dist');
const SITE_ORIGIN = 'https://zqremovalsadelaide.com.au';
const RETIRED_STORAGE_GUIDE = '/adelaide-moving-guides/storage-planning-adelaide/';

// Registry entries that still sit at a vercel.json redirect source as indexable pages.
// The build already drops them (zq-redirects-verified.json) or emits them noindex, so they
// never reach the sitemap. Frozen list: it may only shrink. Retire an entry, then delete its line.
const KNOWN_INDEXABLE_REDIRECT_SOURCES = new Set([
  '/moving-checklist-adelaide/',
  '/adelaide-moving-guides/interstate-moving-checklist-adelaide/',
  '/adelaide-moving-guides/removalists-cost-adelaide-cbd/',
  '/adelaide-moving-guides/removalists-cost-glenelg/',
  '/adelaide-moving-guides/removalists-cost-marion/',
  '/adelaide-moving-guides/packing-checklist-adelaide/',
  '/adelaide-moving-guides/pricing-breakdown-adelaide/',
  '/adelaide-moving-guides/how-long-moves-take-adelaide/',
  '/adelaide-moving-guides/avoiding-damage-adelaide/',
  '/adelaide-moving-guides/moving-from-apartment-buildings-adelaide/',
  '/adelaide-moving-guides/when-to-book-packing-services-adelaide/',
  '/adelaide-moving-guides/moving-heavy-furniture-adelaide/',
  '/adelaide-moving-guides/office-access-planning-adelaide-cbd/',
  '/adelaide-moving-guides/apartment-lift-bookings-adelaide/',
  '/adelaide-moving-guides/coastal-moving-access-adelaide/',
  '/adelaide-to-western-sydney-removals/',
  '/adelaide-to-smithfield-nsw-removals/',
  '/adelaide-to-queensland-removals/',
  '/removalists-elizabeth-downs/',
  '/removalists-elizabeth-vale/',
  '/removalists-blakeview/',
  '/removalists-hallett-cove/',
  '/removalists-north-adelaide/',
  '/removalists-seaford/',
  '/removalists-morphett-vale/',
  '/removalists-noarlunga/',
  '/removalists-reynella/',
  '/services/local-removals-adelaide/',
  '/services/furniture-removals-adelaide/',
  '/services/office-removals-adelaide/',
  '/services/interstate-removals-adelaide/',
  '/services/house-removals-adelaide/',
  '/services/apartment-removals-adelaide/',
  '/services/packing-services-adelaide/',
  '/guides/how-to-choose-removalists-adelaide/',
  '/guides/moving-house-checklist-adelaide/',
  '/guides/interstate-moving-from-adelaide/',
  '/guides/cheap-vs-fixed-price-removalists-adelaide/',
  '/removalists-adelaide-quote/',
  '/removal-companies-adelaide/',
  '/small-removalists-adelaide/',
]);

function normalizePath(value) {
  let pathname = value;
  try {
    pathname = new URL(value, SITE_ORIGIN).pathname;
  } catch {
    // keep raw value
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  if (!pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(pathname)) pathname += '/';
  return pathname;
}

function pathFromOutput(output) {
  const normalized = String(output).replace(/\\/g, '/');
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'index.html'.length)}`;
  return `/${normalized}`;
}

// Plain path redirects that actually move a URL somewhere else. Host-scoped rules (`has`),
// pattern sources, and trailing-slash normalisation (source and destination resolve to the
// same path) are not page retirements.
const redirectSources = new Map(
  readVercelConfig(root).redirects
    .filter((redirect) => !redirect.has && typeof redirect.source === 'string' && !/[:*()]/.test(redirect.source))
    .map((redirect) => [normalizePath(redirect.source), normalizePath(redirect.destination)])
    .filter(([source, destination]) => source !== destination),
);

const registryPages = JSON.parse(readFileSync(path.join(root, 'site-src', 'pages.json'), 'utf8'));

function isIndexable(page) {
  return page.layout !== 'redirect' && !String(page.robots || '').toLowerCase().includes('noindex');
}

function walkHtmlFiles(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    if (statSync(fullPath).isDirectory()) walkHtmlFiles(fullPath, results);
    else if (entry.endsWith('.html')) results.push(fullPath);
  }
  return results;
}

function sitemapPaths() {
  return readdirSync(distDir)
    .filter((name) => /^sitemap.*\.xml$/.test(name))
    .flatMap((name) => [...readFileSync(path.join(distDir, name), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)])
    .map((match) => match[1].trim())
    .filter((loc) => !loc.endsWith('.xml'))
    .map(normalizePath);
}

function internalHrefs(html) {
  return [...html.matchAll(/href="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((href) => href.startsWith('/') && !href.startsWith('//') || href.startsWith(`${SITE_ORIGIN}/`))
    .map((href) => normalizePath(href.split(/[?#]/)[0]));
}

test('no new pages.json entry at a vercel.json redirect source is indexable', () => {
  const violators = registryPages
    .filter(isIndexable)
    .map((page) => pathFromOutput(page.output))
    .filter((pagePath) => redirectSources.has(pagePath));

  const unexpected = violators.filter((pagePath) => !KNOWN_INDEXABLE_REDIRECT_SOURCES.has(pagePath));
  assert.deepEqual(unexpected, [], 'retire these registry entries: they are indexable but vercel.json redirects them');

  const stale = [...KNOWN_INDEXABLE_REDIRECT_SOURCES].filter((pagePath) => !violators.includes(pagePath));
  assert.deepEqual(stale, [], 'these paths no longer violate: remove them from KNOWN_INDEXABLE_REDIRECT_SOURCES');
});

test('the sitemap lists no vercel.json redirect source', () => {
  const urls = sitemapPaths();
  assert.ok(urls.length > 0, 'expected sitemap URLs in site-dist');
  assert.deepEqual(urls.filter((url) => redirectSources.has(url)), []);
});

test('no served built page links to a vercel.json redirect source', () => {
  const offenders = [];
  for (const file of walkHtmlFiles(distDir)) {
    // A file at a redirect source is never served: Vercel answers that path with the redirect.
    if (redirectSources.has(pathFromOutput(path.relative(distDir, file)))) continue;
    const html = readFileSync(file, 'utf8');
    for (const href of new Set(internalHrefs(html))) {
      if (redirectSources.has(href)) offenders.push(`${path.relative(distDir, file)} -> ${href}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('the storage-planning guide is retired: redirected, unregistered, and unlinked in source', () => {
  assert.equal(redirectSources.get(RETIRED_STORAGE_GUIDE), '/adelaide-moving-guides/');

  const registered = [...registryPages, ...getGeneratedPages()]
    .map((page) => pathFromOutput(page.output))
    .filter((pagePath) => pagePath === RETIRED_STORAGE_GUIDE);
  assert.deepEqual(registered, [], 'remove storage-planning from pages.json and the seo-v4 guide registry');

  for (const sourceFile of [
    'scripts/build-site.mjs',
    'site-src/data/seo-v4.mjs',
    'site-src/content/adelaide-moving-guides/index.html',
  ]) {
    const source = readFileSync(path.join(root, sourceFile), 'utf8');
    assert.ok(!source.includes(RETIRED_STORAGE_GUIDE), `${sourceFile} still links the retired storage-planning guide`);
  }
});

test('every suburb supportGuide points at a live guide in the sitemap', () => {
  const source = readFileSync(path.join(root, 'scripts', 'build-site.mjs'), 'utf8');
  const supportGuides = [...source.matchAll(/supportGuide:\s*'([^']+)'/g)].map((match) => match[1]);
  assert.ok(supportGuides.length > 0, 'expected supportGuide values in the suburb registry');

  const live = new Set(sitemapPaths());
  const dead = supportGuides.filter((url) => !live.has(url) || redirectSources.has(url));
  assert.deepEqual([...new Set(dead)], []);
});
