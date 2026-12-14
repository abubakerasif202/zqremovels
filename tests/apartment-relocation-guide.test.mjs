import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the canonical apartment guide explains how to coordinate access at both addresses', () => {
  const route = 'adelaide-moving-guides/apartment-moving-tips-adelaide';
  const url = 'https://zqremovalsadelaide.com.au/' + route + '/';
  const html = readFileSync(new URL('../site-dist/' + route + '/index.html', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../site-dist/sitemap-guides.xml', import.meta.url), 'utf8');

  assert.ok(html.includes('<link rel="canonical" href="' + url + '"'));
  assert.ok(sitemap.includes('<loc>' + url + '</loc>'));
  assert.match(html, /Put both addresses on one timeline/);
  assert.match(html, /one hour for travel and unloading/);
  assert.match(html, /another window before confirming/);
});
