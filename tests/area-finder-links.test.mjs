import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
await import(new URL('scripts/build-site.mjs?areaFinderLinks=' + Date.now(), root).href);

// The homepage area finder injects these links from site.js, so scans of the built HTML never see them.
test('every area finder link reaches a built page without a 404 or a redirect', () => {
  const script = readFileSync(new URL('site.js', root), 'utf8');
  const data = script.match(/const SUBURB_DATA = \[([\s\S]*?)\n  \];/)?.[1];
  assert.ok(data, 'area finder data not found');
  const urls = [...data.matchAll(/url: "([^"]+)"/g)].map(match => match[1]);
  assert.equal(urls.length, [...data.matchAll(/name: "/g)].length);
  const redirected = new Set(JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')).redirects
    .filter(rule => !rule.has && !rule.missing).map(rule => rule.source.replace(/\/?$/, '/')));
  const broken = urls.filter(url => !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/$/.test(url) ||
    !existsSync(new URL('site-dist' + url + 'index.html', root)) || redirected.has(url));
  assert.deepEqual(broken, []);
});
