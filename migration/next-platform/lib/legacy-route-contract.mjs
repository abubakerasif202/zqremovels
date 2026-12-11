import vercel from './legacy-vercel-routes.json' with { type: 'json' };
import { legacyRedirectProjection, localLegacyRedirects } from './legacy-redirects.mjs';

const apex = 'https://zqremovalsadelaide.com.au';
const allowedPatterns = new Map([
  ['/adelaide-moving-guides/:slug.html', '/adelaide-moving-guides/:slug/'],
  ['/adelaide-to-:slug.html', '/adelaide-to-:slug/'],
  ['/removalists-:slug.html', '/removalists-:slug/'],
  ['/:slug(.*-cheap-move.*)', '/cheap-removalists-adelaide/'],
  ['/:slug(.*-budget-movers.*)', '/cheap-removalists-adelaide/'],
  ['/:slug(.*-discount-removals.*)', '/cheap-removalists-adelaide/'],
  ['/:path*/index.html', '/:path*/'],
]);

const legacyHosts = new Set(['zqremovals.au', 'www.zqremovals.au']);
const canonicalAlias = 'www.zqremovalsadelaide.com.au';
const legacyHostSource = '/:path((?!legacy-sitemap\\.xml$).*)';

function hostCondition(rule) {
  if (rule.has?.length !== 1 || rule.has[0].type !== 'host') return undefined;
  return /** @type {const} */ ({ type: 'host', value: rule.has[0].value });
}

export function isLegacySitemapHost(value) {
  return legacyHosts.has((value ?? '').toLowerCase().split(':')[0]);
}

export function localCompleteRedirects() {
  const ordinary = new Map(legacyRedirectProjection.accepted.map((rule, i) => [rule.source, localOrdinary[i]]));
  return vercel.redirects.map((rule) => {
    const match = ordinary.get(rule.source);
    if (match) return match;
    const pattern = allowedPatterns.get(rule.source);
    if (pattern && rule.permanent === true && !rule.has && rule.destination === apex + pattern) {
      return { source: rule.source, destination: pattern, permanent: true };
    }
    const host = hostCondition(rule);
    if (rule.permanent === true && host && legacyHosts.has(host.value)
      && rule.source === legacyHostSource && rule.destination === apex + '/:path') {
      return { source: rule.source, destination: rule.destination, permanent: true, has: [host] };
    }
    if (rule.permanent === true && host?.value === canonicalAlias
      && rule.source === '/(.*)' && rule.destination === apex + '/$1') {
      // Next requires a named parameter for destination substitution.
      return { source: '/:path(.*)', destination: apex + '/:path', permanent: true, has: [host] };
    }
    throw new Error('Unreviewed legacy redirect: ' + rule.source);
  });
}

const localOrdinary = localLegacyRedirects();

export function localLegacySitemapRewrites() {
  return vercel.rewrites.map((rule) => {
    const host = hostCondition(rule);
    if (!host || !legacyHosts.has(host.value) || rule.source !== '/legacy-sitemap.xml'
      || rule.destination !== '/api/legacy-sitemap/') {
      throw new Error('Unreviewed legacy rewrite: ' + rule.source);
    }
    return { source: rule.source, destination: rule.destination, has: [host] };
  });
}
