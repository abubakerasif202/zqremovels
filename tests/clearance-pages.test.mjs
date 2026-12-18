import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { clearancePreviewPages } from '../site-src/data/clearance-pages.mjs';
import { clearanceLinkTargets } from './helpers/clearance-routes.mjs';

test('clearance pages are denied unless the exact review mode is selected outside production', () => {
  for (const env of [{}, { ZQ_CLEARANCE_MODE: 'live' }, { ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'production' }, { ZQ_CLEARANCE_MODE: 'preview', NODE_ENV: 'production', VERCEL_ENV: 'unexpected' }]) {
    assert.deepEqual(clearancePreviewPages(env), []);
  }
});

test('review routes have unique apex canonicals, no indexing or tariff promises, and a dedicated enquiry', async () => {
  const pages = clearancePreviewPages({ ZQ_CLEARANCE_MODE: 'preview', VERCEL_ENV: 'preview' });
  assert.ok(pages.length >= 9);
  const paths = new Set(pages.map(page => '/' + page.output.replace(/index\.html$/, '')));
  assert.equal(paths.size, pages.length);
  const targets = clearanceLinkTargets(pages);
  for (const page of pages) {
    assert.equal(page.canonical, 'https://zqremovalsadelaide.com.au/' + page.output.replace(/index\.html$/, ''));
    assert.equal(page.robots, 'noindex,nofollow');
    assert.equal(page.layout, 'clearance');
    const html = page.contentHtml || await readFile(new URL('../site-src/' + page.contentFile, import.meta.url), 'utf8');
    assert.equal((html.match(/<h1(?:\s|>)/gi) || []).length, 1);
    // Owner decision 2026-12-18: only the $140 disposal fee is published, on the pricing page.
    assert.doesNotMatch(html.replace(/\$140 disposal \(dump\) fee/g, ''), /\$\s*\d|free (?:quote|assessment)|\/contact-us\/#quote-form/i);
    for (const [, route] of html.matchAll(/href="(\/[^"#?]+)(?:[#?][^"]*)?"/g)) {
      assert.ok(targets.has(route), 'unknown clearance route: ' + route);
    }
  }
  assert.ok(paths.has('/get-clearance-quote/'));
});
