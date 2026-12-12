import assert from 'node:assert/strict';
import test from 'node:test';
import { modifyRouteRegex } from 'next/dist/lib/redirect-status.js';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match.js';
import { legacyRedirectProjection, localLegacyRedirects, projectLegacyRedirects } from '../lib/legacy-redirects.mjs';

test('projects all ordinary production redirects and accounts for exclusions', () => {
  const { accepted, omitted, indexPrecedence } = legacyRedirectProjection;
  assert.equal(accepted.length, 373);
  assert.equal(omitted.length, 10);
  assert.equal(omitted.filter(({ reason }) => reason === 'conditional rule').length, 3);
  assert.equal(omitted.filter(({ reason }) => reason === 'nonliteral or operational source').length, 7);
  assert.equal(indexPrecedence.length, 4);
  assert.deepEqual(accepted.filter(({ source }) => source.startsWith('/house-clearance-adelaide')), [
    { source: '/house-clearance-adelaide/', destination: '/property-clearance-adelaide/', statusCode: 301 },
    { source: '/house-clearance-adelaide', destination: '/property-clearance-adelaide/', statusCode: 301 },
    { source: '/house-clearance-adelaide/index.html', destination: '/property-clearance-adelaide/', statusCode: 301 },
  ]);
  assert.deepEqual(accepted.find(({ source }) => source === '/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/index.html'), {
    source: '/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/index.html',
    destination: '/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/',
    statusCode: 308,
  });
});

test('rejects redirects needing conditions, operations, dynamic substitution or a non-apex hop', () => {
  const base = 'https://zqremovalsadelaide.com.au';
  const { accepted, omitted } = projectLegacyRedirects([
    { source: '/go', destination: base + '/contact-us/', permanent: true },
    { source: '/go', destination: base + '/else/', statusCode: 301 },
    { source: '/api/test', destination: base + '/contact-us/', permanent: true },
    { source: '/to-admin', destination: base + '/admin/', permanent: true },
    { source: '/outside', destination: 'https://example.com/', permanent: true },
    { source: '/credentials', destination: 'https://fake@zqremovalsadelaide.com.au/', permanent: true },
    { source: '/query', destination: base + '/contact-us/?x=y', permanent: true },
    { source: '/self', destination: base + '/self', permanent: true },
    { source: '/accounting/:slug', destination: base + '/:slug/', permanent: true },
    { source: '/only-host', destination: base + '/contact-us/', permanent: true, has: [] },
  ]);
  assert.deepEqual(accepted, [{ source: '/go', destination: '/contact-us/', statusCode: 308 }]);
  assert.equal(omitted.length, 9);
  assert.equal(omitted[0].reason, 'shadowed by earlier rule');
});

test('Next custom matching does not accidentally redirect canonical slashed pages or treat periods as wildcards', () => {
  const projected = localLegacyRedirects();
  const { accepted, indexPrecedence } = legacyRedirectProjection;
  const expectedPrecedence = new Set(indexPrecedence.map(({ source }) => source));
  const matchers = projected.map(({ source }) => getPathMatch(source, {
    strict: true, removeUnnamedParams: true, regexModifier: regex => modifyRouteRegex(regex, ['/_next']),
  }));

  for (const [index, { source, destination, statusCode }] of accepted.entries()) {
    assert.equal(matchers.findIndex(match => match(source) !== false), index, source);
    assert.equal(projected[index].destination, destination, source);
    assert.equal(projected[index].statusCode, statusCode, source);
    assert.equal(matchers[index](source.endsWith('/') ? source.slice(0, -1) : source + '/'), false, source);
    if (!expectedPrecedence.has(source)) {
      assert.equal(matchers.findIndex(match => match(destination) !== false), -1, destination);
    }
  }
  assert.equal(matchers.findIndex(match => match('/about-html') !== false), -1);
});
