import { readFile } from 'node:fs/promises';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { DOCUMENT_NODE, ELEMENT_NODE, TEXT_NODE, parse, type DocumentNode } from 'ultrahtml';
import canonicalPaths from './fixtures/live-canonical-paths.json' with { type: 'json' };

const apex = 'https://zqremovalsadelaide.com.au';
const noindexDirective = /(?:^|[\s,])noindex(?:$|[\s,])/i;
const utilityPaths = [
  '/privacy-policy/',
  '/terms-and-conditions/',
  '/book-consultation/',
  '/thank-you/',
  '/get-clearance-quote/',
] as const;

type RouteResult = {
  path: string;
  status?: number;
  problems: string[];
};

function tagsOf(html: string, tagName: 'link' | 'meta') {
  return [...html.matchAll(new RegExp('<' + tagName + '\\b(?:[^>"\\x27]|"[^"]*"|\\x27[^\\x27]*\\x27)*>', 'gi'))]
    .map(([tag]) => {
      const attrs = new Map<string, string>();
      for (const match of tag.slice(tagName.length + 1).matchAll(/\s([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
        const [, key, doubleQuoted, singleQuoted, unquoted] = match;
        attrs.set(key.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted ?? '');
      }
      return attrs;
    });
}

function decodeHtml(value: string) {
  // React resource metadata escapes these characters; decode one layer only.
  const entities: Record<string, string> = { amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', nbsp: '\u00a0' };
  return value.replace(/&(#(?:x[\da-f]+|\d+)|amp|apos|quot|lt|gt|nbsp);/gi, (entity, raw: string) => {
    const token = raw.toLowerCase();
    if (!token.startsWith('#')) return entities[token] ?? entity;
    const codepoint = token.startsWith('#x') ? Number.parseInt(token.slice(2), 16) : Number.parseInt(token.slice(1), 10);
    return codepoint >= 0 && codepoint <= 0x10ffff ? String.fromCodePoint(codepoint) : entity;
  });
}

function textOf(node: DocumentNode | DocumentNode['children'][number]): string {
  if (node.type === TEXT_NODE) return node.value;
  if (node.type === DOCUMENT_NODE || node.type === ELEMENT_NODE) return node.children.map(textOf).join('');
  return '';
}

function normalizeHeading(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function headingText(markup: string) {
  const tree: DocumentNode = parse(markup);
  return normalizeHeading(decodeHtml(textOf(tree)));
}

type ProjectedSeo = { route: string; title: string; description: string; h1: string };
const customHeadingPaths = new Set(['/', '/removalists-adelaide-prices/', '/property-clearance-adelaide/']);

async function verifyRoute(request: APIRequestContext, path: string, expected?: ProjectedSeo, expectIndexable = false): Promise<RouteResult> {
  const result: RouteResult = { path, problems: [] };
  try {
    const response = await request.get(path, { maxRedirects: 0, timeout: 10_000 });
    try {
      result.status = response.status();
      const headers = response.headers();
      if (result.status !== 200) {
        result.problems.push('expected HTTP 200, got ' + result.status + (headers.location ? ' → ' + headers.location : ''));
        return result;
      }
      if (!/^text\/html(?:;|$)/i.test(headers['content-type'] ?? '')) result.problems.push('expected HTML content type');
      if (noindexDirective.test(headers['x-robots-tag'] ?? '') === expectIndexable) result.problems.push('incorrect X-Robots-Tag indexability');

      const html = await response.text();
      const inboxes = [...html.matchAll(/mailto:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/gi)].map(([, email]) => email.toLowerCase());
      if (inboxes.some((email) => email !== 'admin@zqremovalsadelaide.com.au')) result.problems.push('unexpected contact inbox');
      const head = /<head\b[^>]*>([\s\S]*?)<\/head\s*>/i.exec(html)?.[1] ?? '';
      const canonicals = tagsOf(head, 'link')
        .filter((attrs) => attrs.get('rel')?.split(/\s+/).includes('canonical'))
        .map((attrs) => attrs.get('href'));
      if (canonicals.length !== 1 || canonicals[0] !== apex + path) {
        result.problems.push('expected one canonical ' + apex + path + ', got ' + JSON.stringify(canonicals));
      }
      const metas = tagsOf(head, 'meta');
      const descriptions = metas.filter((attrs) => attrs.get('name')?.toLowerCase() === 'description');
      if (descriptions.length !== 1 || !descriptions[0].get('content')?.trim()) result.problems.push('expected one nonempty description');
      const robots = metas.filter((attrs) => attrs.get('name')?.toLowerCase() === 'robots');
      const expectedDirective = expectIndexable ? indexDirective : noindexDirective;
      if (robots.length !== 1 || !expectedDirective.test(robots[0].get('content') ?? '')
        || (expectIndexable && noindexDirective.test(robots[0].get('content') ?? ''))) result.problems.push('incorrect robots meta tag');
      const titles = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
      if (titles.length !== 1 || !titles[0][1].trim()) result.problems.push('expected one nonempty title');

      const main = /<main\b[^>]*>([\s\S]*?)<\/main\s*>/i.exec(html)?.[1] ?? '';
      const headings = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)];
      if (headings.length !== 1 || !headingText(headings[0][1])) result.problems.push('expected one nonempty H1 in main');
      if (expected) {
        if (titles.length === 1 && decodeHtml(titles[0][1]).trim() !== expected.title) {
          result.problems.push('title differs from source SEO catalogue');
        }
        if (descriptions.length === 1 && decodeHtml(descriptions[0].get('content') ?? '') !== expected.description) {
          result.problems.push('description differs from source SEO catalogue');
        }
        if (!customHeadingPaths.has(path) && headings.length === 1 && headingText(headings[0][1]) !== normalizeHeading(expected.h1)) {
          result.problems.push('H1 differs from source SEO catalogue');
        }
      }

      return result;
    } finally {
      await response.dispose();
    }
  } catch (error: unknown) {
    result.problems.push(error instanceof Error ? error.message : String(error));
    return result;
  }
}

async function verifyRouteSet(request: APIRequestContext, paths: readonly string[], seo?: ReadonlyMap<string, ProjectedSeo>, expectIndexable = false) {
  const results: RouteResult[] = [];
  for (let start = 0; start < paths.length; start += 6) {
    results.push(...await Promise.all(paths.slice(start, start + 6).map((path) => verifyRoute(request, path, seo?.get(path), expectIndexable))));
  }
  return results;
}

async function checkRouteSet(request: APIRequestContext, paths: readonly string[], name: string, seo?: ReadonlyMap<string, ProjectedSeo>, expectIndexable = false) {
  const results = await verifyRouteSet(request, paths, seo, expectIndexable);
  const failures = results.filter(({ problems }) => problems.length);
  await test.info().attach(name, {
    body: JSON.stringify({ checked: results.length, passed: results.length - failures.length, results }, null, 2),
    contentType: 'application/json',
  });
  const details = failures.map(({ path, problems }) => path + ': ' + problems.join('; '));
  expect(failures.length, details.join('\n')).toBe(0);
}

function assertLoopback(baseURL: string | undefined) {
  expect(baseURL).toBeTruthy();
  const url = new URL(baseURL ?? '');
  expect(url.protocol).toBe('http:');
  expect(url.hostname).toBe('127.0.0.1');
}

test('serves all 89 verified live canonical paths with the selected indexing policy', async ({ request, baseURL }) => {
  assertLoopback(baseURL);
  expect(canonicalPaths).toHaveLength(89);
  expect(new Set(canonicalPaths).size).toBe(89);
  expect(canonicalPaths.filter((path) => !/^\/(?:[a-z0-9-]+\/)*$/.test(path))).toEqual([]);
  const source: ProjectedSeo[] = JSON.parse(await readFile(new URL('../.generated/public-seo.json', import.meta.url), 'utf8'));
  const seo = new Map(source.map((entry) => [entry.route, entry]));
  expect(source).toHaveLength(seo.size);
  expect(canonicalPaths.filter((path) => !seo.has(path))).toEqual([]);
  await checkRouteSet(request, canonicalPaths, 'live-canonical-path-parity', seo, test.info().config.metadata.localIndexingFixture === true);
});

test('serves legal, consultation, and enquiry utilities as local noindex pages', async ({ request, baseURL }) => {
  assertLoopback(baseURL);
  expect(utilityPaths.every((path) => !canonicalPaths.includes(path))).toBe(true);
  await checkRouteSet(request, utilityPaths, 'local-utility-path-parity');
});

test('keeps operational pages closed and serves the selected robots.txt policy', async ({ request, baseURL }) => {
  assertLoopback(baseURL);
  const fixture = test.info().config.metadata.localIndexingFixture === true;
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const robotsText = await robots.text();
  if (fixture) {
    expect(robotsText).toMatch(/^Allow: \/$/m);
    expect(robotsText).not.toMatch(/^Disallow: \/$/m);
    expect(robotsText).toContain('Sitemap: ' + apex + '/sitemap.xml');
  } else {
    expect(robotsText).toMatch(/^Disallow: \/$/m);
    expect(robots.headers()['x-robots-tag']).toMatch(noindexDirective);
  }
  for (const path of ['/book/', '/__zq_missing_render_probe__/']) {
    const missing = await request.get(path, { maxRedirects: 0 });
    expect(missing.status(), path).toBe(404);
    const html = await missing.text();
    expect(tagsOf(html, 'meta').some((attrs) => attrs.get('name') === 'robots'
      && noindexDirective.test(attrs.get('content') ?? '')), path).toBe(true);
  }
});


type ProjectedRoute = { route: string; canonical: string; intendedRobots: string };
type SpecialistRoute = { slug: string; canonical: string };
const indexDirective = /(?:^|[\s,])index(?:$|[\s,])/i;

test('matches the complete baseline path set in the intended production route catalogue', async () => {
  const projected: ProjectedRoute[] = JSON.parse(await readFile(new URL('../.generated/public-pages.json', import.meta.url), 'utf8'));
  const specialists: SpecialistRoute[] = JSON.parse(await readFile(new URL('../.generated/specialist-clearance.json', import.meta.url), 'utf8'));
  const bespokeCanonicalPaths = ['/', '/property-clearance-adelaide/', '/removalists-adelaide-prices/'];

  for (const { route, canonical, intendedRobots } of projected) {
    expect(canonical, route).toBe(apex + route);
    expect(indexDirective.test(intendedRobots) !== noindexDirective.test(intendedRobots), route).toBe(true);
  }
  const specialistPaths = specialists.map(({ slug, canonical }) => {
    const path = '/' + slug + '/';
    expect(canonical, path).toBe(apex + path);
    return path;
  });
  const intendedIndexable = [
    ...projected.filter(({ intendedRobots }) => indexDirective.test(intendedRobots)).map(({ route }) => route),
    ...specialistPaths,
    ...bespokeCanonicalPaths,
  ].sort();
  const intendedUtility = [
    ...projected.filter(({ intendedRobots }) => noindexDirective.test(intendedRobots)).map(({ route }) => route),
    '/get-clearance-quote/',
  ].sort();

  expect(intendedIndexable).toEqual([...canonicalPaths].sort());
  expect(intendedUtility).toEqual([...utilityPaths].sort());
});
