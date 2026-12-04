import { readFileSync } from 'node:fs';
import { getGeneratedPages, isVerifiedRedirectSource, mergePagesByOutput } from '../../site-src/data/seo-v4.mjs';
import { readVercelConfig } from './vercel-config.mjs';

export function clearanceLinkTargets(clearancePages) {
  const staticPages = JSON.parse(readFileSync(new URL('../../site-src/pages.json', import.meta.url), 'utf8'));
  const redirectSources = new Set(readVercelConfig().redirects.map(rule => rule.source));
  const pages = mergePagesByOutput(staticPages, getGeneratedPages(), clearancePages);
  return new Set(pages
    .filter(page => page.layout !== 'redirect' && page.canonical && !isVerifiedRedirectSource(page))
    .map(page => new URL(page.canonical).pathname)
    .filter(route => !redirectSources.has(route)));
}
