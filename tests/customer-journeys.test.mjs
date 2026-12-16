import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

await import('../scripts/build-site.mjs');

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('legacy guide root redirects without matching children', () => {
  const { redirects } = JSON.parse(read('vercel.json'));
  assert.deepEqual(redirects.filter(({ source }) => source === '/guides/'), [{
    source: '/guides/',
    destination: 'https://zqremovalsadelaide.com.au/adelaide-moving-guides/',
    permanent: true,
  }]);
  assert.ok(redirects.some(({ source }) => source === '/guides/apartment-moving-tips-adelaide/'));
});

test('service chooser has crawlable entry and destinations and preserves the piano child', () => {
  const html = read('site-dist/services/index.html');
  assert.equal([...html.matchAll(/<h1\b/gi)].length, 1);
  assert.match(html, /rel="canonical" href="https:\/\/zqremovalsadelaide\.com\.au\/services\/"/);
  assert.match(html, /property="og:url" content="https:\/\/zqremovalsadelaide\.com\.au\/services\/"/);
  assert.match(html, /href="\/contact-us\/#quote-form"/);
  assert.match(read('site-dist/index.html'), /href="\/services\/"/);
  assert.match(read('site-dist/sitemap-services.xml'), /<loc>https:\/\/zqremovalsadelaide\.com\.au\/services\/<\/loc>/);
  assert.match(read('site-dist/services/piano-movers-adelaide/index.html'), /<h1\b/i);
});
test('affected destinations have two reachable, crawlable incoming pages', () => {
  const root = new URL('../site-dist/', import.meta.url);
  const origin = 'https://zqremovalsadelaide.com.au';
  const pages = new Map();
  for (const file of readdirSync(root, { recursive: true })) {
    const normalized = file.replaceAll('\\', '/');
    if (normalized !== 'index.html' && !normalized.endsWith('/index.html')) continue;
    const route = '/' + normalized.slice(0, -'index.html'.length);
    const html = read('site-dist/' + normalized);
    const links = new Set();
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
      if (!href.startsWith('/') && !href.startsWith(origin + '/')) continue;
      const target = new URL(href, origin);
      if (target.origin === origin) links.add(target.pathname);
    }
    pages.set(route, links);
  }
  const reachable = new Set(['/']);
  for (const route of reachable) {
    for (const link of pages.get(route) ?? []) {
      if (pages.has(link)) reachable.add(link);
    }
  }
  const destinations = [
    ...['semaphore', 'brighton', 'woodcroft', 'walkerville', 'henley-beach-south', 'toorak-gardens',
      'unley-park', 'allenby-gardens', 'tea-tree-gully', 'mount-barker'].map(slug => '/removalists-' + slug + '/'),
    '/adelaide-moving-guides/office-relocation-checklist-adelaide/',
    '/adelaide-moving-guides/how-to-prepare-furniture-for-moving/',
    '/adelaide-moving-guides/estimate-moving-volume-adelaide/',
  ];
  for (const target of destinations) {
    assert.ok(reachable.has(target), target);
    assert.ok([...reachable].filter(route => route !== target && pages.get(route)?.has(target)).length >= 2, target);
  }
});

test('volume worksheet has an indexed canonical and editorial schema', () => {
  const route = '/adelaide-moving-guides/estimate-moving-volume-adelaide/';
  const canonical = 'https://zqremovalsadelaide.com.au' + route;
  const html = read('site-dist' + route + 'index.html');
  assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
  assert.ok(read('site-dist/sitemap-guides.xml').includes('<loc>' + canonical + '</loc>'));
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json));
  assert.ok(schema.some(node => [node['@type']].flat().includes('Article') && node.mainEntityOfPage?.['@id'] === canonical + '#webpage'));
  assert.ok(read('site-dist/removalists-adelaide-prices/index.html').includes('href="' + route + '"'));
});
