import test from 'node:test';
import assert from 'node:assert/strict';
import { meaningfulContentHash, resolveContentLastmod, updatedHistoryRecord } from '../scripts/sitemap-content-history.mjs';
const url = 'https://zqremovalsadelaide.com.au/example/';
const html = '<title>Moving advice</title><main class="old"><h1>Plan a move</h1><p>Pack carefully.</p><a href="/contact-us/">Quote</a></main>';
const history = { pages: { [url]: { hash: meaningfulContentHash(html), lastmod: '2026-09-28' } } };

test('persistent dates survive rebuilds without Git or a build clock', () => {
  assert.equal(resolveContentLastmod(JSON.parse(JSON.stringify(history)), url, html), '2026-09-28');
  assert.equal(resolveContentLastmod(history, url, html.replace('class="old"', 'class="new" data-build="other"')), '2026-09-28');
  assert.equal(resolveContentLastmod(history, url, html + '<script src="/site.js?v=new-build"></script>'), '2026-09-28');
});
test('meaningful copy, link, metadata and structured data changes require a reviewed date', () => {
  for (const changed of [html.replace('Pack carefully.', 'Plan access.'), html.replace('/contact-us/', '/packing-services-adelaide/'), html.replace('Moving advice', 'Packing advice'), html + '<script type="application/ld+json">{"@type":"Service","name":"Packing"}</script>']) {
    assert.equal(resolveContentLastmod(history, url, changed), undefined);
  }
});
test('unknown dates and missing history are omitted instead of using today', () => {
  assert.equal(resolveContentLastmod({}, url, html), undefined);
  assert.equal(resolveContentLastmod({ pages: { [url]: { hash: meaningfulContentHash(html) } } }, url, html), undefined);
  assert.throws(() => meaningfulContentHash('<header>No main</header>'), /without main/);
});

test('content fingerprint ignores comments and scripts even when nested markers are spliced together', () => {
  const base = '<html><head><title>T</title></head><body><main><p>Same</p>MARK</main></body></html>';
  const plain = meaningfulContentHash(base.replace('MARK', ''));
  assert.equal(meaningfulContentHash(base.replace('MARK', '<!--x-->')), plain);
  assert.equal(meaningfulContentHash(base.replace('MARK', '<!<!---->--><script>alert(1)</script>')), meaningfulContentHash(base.replace('MARK', '<!<!---->-->')));
  assert.equal(meaningfulContentHash(base.replace('MARK', '<SCRIPT>1</SCRIPT><style>a{}</style>')), plain);
  assert.notEqual(meaningfulContentHash(base.replace('Same', 'Changed')), plain);
  assert.match(plain, /^c2:[0-9a-f]{14}-[0-9a-f]+$/);
});

test('a refreshed Google review count does not change the fingerprint, other numbers do', () => {
  const page = (count, price = '71.50') => `<title>Rated 5.0 from ${count} Google reviews</title>
    <meta name="description" content="Removalists rated 5.0 from ${count} Google reviews. From $${price}.">
    <main><p>Rated 5.0 from ${count} Google reviews.</p><strong>5.0 &#9733;</strong> from <span>${count} Google reviews</span>
    <span><strong>5.0</strong> from ${count} <span>Google reviews</span></span><p>Google shows ${count} reviews.</p>
    <p>There are ${count} Google reviews.</p><a>Read all ${count} reviews on Google</a><p>Small truck $${price} per 30 minutes.</p></main>
    <script type="application/ld+json">{"@type":"WebPage","description":"Rated 5.0 from ${count} Google reviews."}</script>`;
  assert.equal(meaningfulContentHash(page(111)), meaningfulContentHash(page(109)));
  assert.notEqual(meaningfulContentHash(page(109, '82.50')), meaningfulContentHash(page(109)));
  assert.notEqual(meaningfulContentHash(page(109).replace('Rated 5.0', 'Rated 4.9')), meaningfulContentHash(page(109)));
});

test('the production render hash dates the page beside the default render hash', () => {
  const production = html.replace('</main>', '<section><h2>Property clearance</h2></section></main>');
  const record = { hash: meaningfulContentHash(html), productionHash: meaningfulContentHash(production), lastmod: '2026-12-02' };
  const both = { pages: { [url]: record } };
  assert.equal(resolveContentLastmod(both, url, html), '2026-12-02');
  assert.equal(resolveContentLastmod(both, url, production), '2026-12-02');
  assert.equal(resolveContentLastmod(both, url, production.replace('Property clearance', 'House clearance')), undefined);
  const productionOnly = { pages: { [url]: { productionHash: record.productionHash, lastmod: '2026-12-01' } } };
  assert.equal(resolveContentLastmod(productionOnly, url, production), '2026-12-01');
});

test('history records keep the production hash only for the content it was recorded from', () => {
  const base = { hash: 'c2:a', lastmod: '2026-11-30' };
  assert.equal(updatedHistoryRecord(base, 'c2:a', '2026-12-02'), null);
  assert.deepEqual(updatedHistoryRecord(base, 'c2:p', '2026-12-02', 'productionHash'), { hash: 'c2:a', productionHash: 'c2:p', lastmod: '2026-12-02' });
  assert.deepEqual(updatedHistoryRecord(undefined, 'c2:p', '2026-12-01', 'productionHash'), { productionHash: 'c2:p', lastmod: '2026-12-01' });
  const withProduction = { hash: 'c2:a', productionHash: 'c2:p', lastmod: '2026-12-02' };
  assert.equal(updatedHistoryRecord(withProduction, 'c2:p', '2026-12-03', 'productionHash'), null);
  // A page whose default content changed after the production-only content keeps the later date.
  assert.deepEqual(updatedHistoryRecord({ hash: 'c2:a', lastmod: '2026-12-02' }, 'c2:p', '2026-12-01', 'productionHash'),
    { hash: 'c2:a', productionHash: 'c2:p', lastmod: '2026-12-02' });
  // A new default-render change drops the production hash of the older content.
  assert.deepEqual(updatedHistoryRecord(withProduction, 'c2:b', '2026-12-03'), { hash: 'c2:b', lastmod: '2026-12-03' });
});
