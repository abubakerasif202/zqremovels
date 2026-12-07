import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Requires a completed `npm run build` (site-dist).
const HOST = 'https://zqremovalsadelaide.com.au';
const DIST = 'site-dist';

const sitemapPaths = ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml']
  .flatMap((file) => [...readFileSync(path.join(DIST, file), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
  .map((url) => url.replace(HOST, ''));

const readPage = (urlPath) => readFileSync(path.join(DIST, urlPath, 'index.html'), 'utf8');
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function jsonLdBreadcrumbNames(html) {
  for (const [, raw] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const value = JSON.parse(raw);
    const nodes = Array.isArray(value) ? value : value['@graph'] || [value];
    const list = nodes.find((node) => node?.['@type'] === 'BreadcrumbList');
    if (list) return list.itemListElement.map((entry) => entry.name);
  }
  return null;
}

test('sitemap pages render visible breadcrumbs inside <main>, never above the header or skip link', () => {
  assert.ok(sitemapPaths.length > 40, 'expected the generated sitemaps to list the indexable pages');
  for (const urlPath of sitemapPaths) {
    const html = readPage(urlPath);
    const body = html.slice(html.indexOf('<body'));
    const crumb = body.search(/<nav[^>]*aria-label="Breadcrumb"/);
    if (crumb === -1) continue;
    const main = body.search(/<main\b/);
    assert.ok(main !== -1 && crumb > main, `${urlPath}: breadcrumb must sit inside <main>, after the site header`);
    const skip = body.indexOf('class="skip-link"');
    assert.ok(skip === -1 || skip < crumb, `${urlPath}: skip link must come before the breadcrumb`);
  }
});

test('the homepage has no single-item breadcrumb', () => {
  assert.doesNotMatch(readPage('/'), /aria-label="Breadcrumb"/);
});

test('visible breadcrumb trails match their BreadcrumbList structured data', () => {
  for (const urlPath of sitemapPaths) {
    const html = readPage(urlPath);
    const nav = html.match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    const schemaNames = jsonLdBreadcrumbNames(html);
    if (!nav || !schemaNames) continue;
    const visibleNames = [...nav.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1]));
    assert.equal(visibleNames.length, schemaNames.length, `${urlPath}: visible trail ${JSON.stringify(visibleNames)} vs schema ${JSON.stringify(schemaNames)}`);
    visibleNames.forEach((name, index) => {
      assert.ok(!/\|\s*ZQ Removals/i.test(name), `${urlPath}: breadcrumb label leaks the page-title brand suffix`);
      assert.equal(name.toLowerCase(), String(schemaNames[index]).toLowerCase(), `${urlPath}: breadcrumb item ${index + 1}`);
    });
  }
});
