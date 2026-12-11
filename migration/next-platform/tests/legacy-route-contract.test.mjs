import assert from 'node:assert/strict';
import test from 'node:test';
import { modifyRouteRegex } from 'next/dist/lib/redirect-status.js';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match.js';
import { localCompleteRedirects, localLegacySitemapRewrites, isLegacySitemapHost } from '../lib/legacy-route-contract.mjs';
import { legacyRedirectProjection } from '../lib/legacy-redirects.mjs';

test('extended redirects preserve source order and all 373 previous loopback first hops', () => {
  const redirects = localCompleteRedirects();
  assert.equal(redirects.length, 383);
  assert.equal(redirects.filter(({ has }) => has).length, 3);
  const predicates = redirects.filter(({ has }) => !has).map((route) => ({
    route,
    match: getPathMatch(route.source, {
      strict: true, removeUnnamedParams: true, regexModifier: (regex) => modifyRouteRegex(regex, ['/_next']),
    }),
  }));
  for (const { source, destination, statusCode } of legacyRedirectProjection.accepted) {
    const first = predicates.find(({ match }) => match(source) !== false)?.route;
    assert.ok(first, source);
    assert.equal(first.statusCode ?? 308, statusCode, source);
    assert.equal(first.destination.replace('/:path*/', source.replace(/index\.html$/, '')), destination, source);
  }
});

test('legacy XML rewrite maps only its two expected hosts', () => {
  assert.deepEqual(localLegacySitemapRewrites().map((rule) => rule.has[0].value).sort(), ['www.zqremovals.au', 'zqremovals.au']);
  assert.ok(isLegacySitemapHost('WWW.ZQREMOVALS.AU:443'));
  assert.ok(isLegacySitemapHost('zqremovals.au'));
  assert.ok(!isLegacySitemapHost('www.zqremovalsadelaide.com.au'));
  assert.ok(!isLegacySitemapHost('127.0.0.1:4616'));
});
