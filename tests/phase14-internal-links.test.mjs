import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { analyse, crawl, directoryFetcher, extractLinks, toCsv } from './helpers/link-graph.mjs';

// Requires a completed `npm run build` (site-dist).
const DIST = 'site-dist';
const ORIGIN = 'https://zqremovalsadelaide.com.au';

test('links are classified as navigation or contextual by the region they sit in', () => {
  const html = `<html><body>
    <header><a href="/">Logo</a><nav><a href="/a/">Menu A</a></nav></header>
    <main>
      <nav aria-label="Breadcrumb"><a href="/b/">Crumb</a></nav>
      <p>See <a href="/c/">the <strong>C</strong>   page</a>, <a href="/d/"><img src="x.png" alt="Dee"></a> and <a href="/e/" aria-label="Eee"></a>.</p>
      <aside><a href="/f/">Aside</a></aside>
    </main>
    <footer><a href="/g/">Footer</a></footer>
    <a href="/h/">Outside</a><a name="x">no href</a></body></html>`;
  const byHref = Object.fromEntries(extractLinks(html).map((link) => [link.href, link]));
  assert.equal(byHref['/'].region, 'nav');
  assert.equal(byHref['/a/'].region, 'nav');
  assert.equal(byHref['/b/'].region, 'nav');
  assert.equal(byHref['/c/'].region, 'contextual');
  assert.equal(byHref['/c/'].text, 'the c page');
  assert.equal(byHref['/d/'].text, 'dee');
  assert.equal(byHref['/e/'].text, 'eee');
  assert.equal(byHref['/f/'].region, 'nav');
  assert.equal(byHref['/g/'].region, 'nav');
  assert.equal(byHref['/h/'].region, 'other');
  assert.equal(Object.keys(byHref).length, 9);
});

test('the crawler reports broken links, redirects, orphans and depth on a small site', async () => {
  const site = {
    '/': { status: 200, html: '<body><main><a href="/a/">A</a><a href="/old/">Old</a><a href="/missing/">Gone</a></main></body>' },
    '/a/': { status: 200, html: '<body><main><a href="/b/">B</a></main></body>' },
    '/b/': { status: 200, html: '<body><main>end</main></body>' },
    '/orphan/': { status: 200, html: '<body><main><a href="/b/">B</a></main></body>' },
    '/old/': { status: 301, location: '/a/' },
  };
  const fetchRoute = async (route) => site[route] || { status: 404 };
  const graph = await crawl({ origin: ORIGIN, fetchRoute, seeds: ['/', '/a/', '/b/', '/orphan/'] });
  const { summary, broken, redirected } = analyse(graph);
  const row = (url) => summary.find((r) => r.url === url);
  assert.deepEqual(broken.map((e) => e.href), ['/missing/']);
  assert.deepEqual(redirected.map((e) => [e.href, e.to]), [['/old/', '/a/']]);
  assert.equal(row('/b/').depth, 2);
  assert.equal(row('/orphan/').orphan, true);
  assert.equal(row('/orphan/').depth, null);
  assert.equal(row('/b/').uniqueContextualReferrers, 2);
  assert.match(toCsv(summary), /^url,indexable,canonical_ok,depth,/);
});

const routesIn = (dir) => readdirSync(dir, { recursive: true })
  .filter((file) => file.endsWith('index.html'))
  .map((file) => path.dirname(file).replaceAll('\\', '/'))
  .map((dir) => (dir === '.' ? '/' : `/${dir}/`));

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const graph = await crawl({
  origin: ORIGIN, fetchRoute: directoryFetcher(DIST, { origin: ORIGIN, redirects: vercel.redirects }), seeds: routesIn(DIST),
});
const report = analyse(graph);
const row = (url) => report.summary.find((r) => r.url === url);

test('the built site has no broken, redirected, orphaned or non-canonical internal links', () => {
  const describe = (edges) => edges.slice(0, 10).map((e) => `${e.from} -> ${e.href}`);
  assert.deepEqual(describe(report.broken), []);
  assert.deepEqual(describe(report.redirected), []);
  assert.deepEqual(report.summary.filter((r) => r.orphan).map((r) => r.url), []);
  assert.deepEqual(report.canonicalMismatch.map((r) => r.url), []);
  assert.deepEqual(report.summary.filter((r) => r.indexable && r.depth === null).map((r) => r.url), []);
});

// Floors are the Phase 14 baseline (unique pages linking in from inside <main>) minus a small margin.
const contextualReferrerFloors = {
  '/removalists-adelaide/': 40,
  '/removalists-adelaide-prices/': 50,
  '/office-removals-adelaide/': 35,
  '/cheap-removalists-adelaide/': 4,
  '/same-day-removalists-adelaide/': 7,
  '/removalists-adelaide-hills/': 3,
  '/removalists-northern-adelaide/': 12,
  '/removalists-southern-adelaide/': 10,
  '/removalists-unley-park/': 7,
  '/removalists-medindie/': 4,
  '/removalists-hyde-park/': 5,
  '/removalists-toorak-gardens/': 9,
  '/removalists-malvern/': 5,
  '/removalists-west-lakes/': 5,
  '/removalists-salisbury/': 35,
  '/removalists-marion/': 35,
  '/removalists-norwood/': 38,
  '/removalists-mawson-lakes/': 35,
};

for (const [url, floor] of Object.entries(contextualReferrerFloors)) {
  test(`${url} keeps at least ${floor} contextual referrers`, () => {
    const page = row(url);
    assert.ok(page, `${url} must be built and reachable`);
    assert.equal(page.indexable, true);
    assert.ok(page.depth !== null && page.depth <= 2, `${url} must be within two clicks of the homepage, depth ${page.depth}`);
    assert.ok(page.uniqueContextualReferrers >= floor, `${url} has ${page.uniqueContextualReferrers} contextual referrers, floor ${floor}`);
  });
}

test('the homepage reaches every indexable page within two clicks', () => {
  const deep = report.summary.filter((r) => r.indexable && (r.depth === null || r.depth > 2));
  assert.deepEqual(deep.map((r) => `${r.url} (${r.depth})`), []);
});

test('entities are decoded once, so an escaped ampersand never becomes a second decode', () => {
  const html = '<body><main><a href="/a?x=1&amp;lt;y">Tom &amp;lt; Jerry</a></main></body>';
  const [link] = extractLinks(html);
  assert.equal(link.text, 'tom &lt; jerry');
  assert.ok(String(link.href ?? link.url ?? link.target).includes('x=1&lt;y'));
});
