import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { clearanceBuildMode, clearanceReadiness } from '../lib/clearance/activation.server.mjs';
import { clearancePreviewPages, clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';
import { getGeneratedPages, getRouteCoverageReport, getSuburbDataset, isVerifiedRedirectSource, mergePagesByOutput, seoConfig, zqServiceSitemapOutputs } from '../site-src/data/seo-v4.mjs';

const root = process.cwd();
const distRoot = path.join(root, 'site-dist');
const staticPages = JSON.parse(await readFile(path.join(root, 'site-src', 'pages.json'), 'utf8'));
const vercelConfig = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
const generatedPages = getGeneratedPages();
const clearanceMode = clearanceBuildMode(process.env);
const launchPages = clearanceMode === 'live'
  ? clearanceReleasePages(clearanceReadiness(process.env).capabilities.find(capability => capability.name === 'indexing').enabled)
  : [];
const allGeneratedPages = [...generatedPages, ...launchPages];
const pages = mergePagesByOutput(staticPages, allGeneratedPages)
  .filter((page) => !isVerifiedRedirectSource(page))
  .filter((page) => (page.robots !== 'noindex,follow' || page.extra) && !normalizeOutput(page.output).startsWith('guides/'));
const generatedSuburbOutputs = new Set(
  generatedPages.filter((page) => page.generatedKind === 'suburb').map((page) => normalizeOutput(page.output)),
);
const generatedCommercialOutputs = new Set(
  generatedPages.filter((page) => page.generatedKind === 'commercial').map((page) => normalizeOutput(page.output)),
);

function getAstroExpectedOutputPath(pageOutput) {
  const normalized = pageOutput.replace(/\\/g, '/');
  
  if (normalized === 'index.html') {
    return 'index.html';
  }
  
  if (normalized === '404.html' || normalized === '404/index.html') {
    return '404.html';
  }
  
  if (normalized.endsWith('/index.html')) {
    return normalized;
  }
  
  if (normalized.endsWith('.html')) {
    const prefix = normalized.slice(0, -5);
    return `${prefix}/index.html`;
  }
  
  return `${normalized}/index.html`;
}

const allPages = mergePagesByOutput(staticPages, allGeneratedPages)
  .filter((page) => !isVerifiedRedirectSource(page));
const redirectAudit = buildRedirectAudit(allPages, vercelConfig);
const expectedToOutput = new Map();
for (const page of allPages) {
  const expected = getAstroExpectedOutputPath(page.output).replace(/\\/g, '/');
  if (!expectedToOutput.has(expected)) {
    expectedToOutput.set(expected, []);
  }
  expectedToOutput.get(expected).push(page.output.replace(/\\/g, '/'));
}

const htmlFiles = await collectHtmlFiles(distRoot);
const htmlMap = new Map();
for (const file of htmlFiles) {
  const content = await readFile(path.join(distRoot, file), 'utf8');
  const mappedOutputs = expectedToOutput.get(file);
  if (mappedOutputs) {
    for (const mappedOutput of mappedOutputs) {
      htmlMap.set(mappedOutput, content);
    }
  } else {
    htmlMap.set(file, content);
  }
}

const routeByOutput = new Map(pages.map((page) => [normalizeOutput(page.output), page]));
const graph = buildInternalLinkGraph(htmlMap, routeByOutput);

const failures = [];
const warnings = [];
if (clearanceMode === 'off' || clearanceMode === 'live') {
  const available = new Set(launchPages.map(page => page.output));
  for (const { output } of clearancePreviewPages({ ZQ_CLEARANCE_MODE: 'preview' })) {
    if (htmlMap.has(output) !== available.has(output)) failures.push(`Unexpected clearance publication state: ${output}`);
  }
}
checkDuplicateMeta('title', (file) => extractFirst(htmlMap.get(file), /<title>(.*?)<\/title>/i), failures);
checkDuplicateMeta('description', (file) => extractFirst(htmlMap.get(file), /<meta name="description" content="([^"]+)"/i), failures);

for (const page of pages) {
  const normalizedOutput = page.output.replace(/\\/g, '/');
  const html = htmlMap.get(normalizedOutput) || htmlMap.get(normalizedOutput.replace(/^adelaide-moving-guides\//, 'guides/'));
  if (!html) {
    failures.push(`missing output: ${page.output}`);
    continue;
  }
  const canonical = extractFirst(html, /<link rel="canonical" href="([^"]+)"/i);
  const title = extractFirst(html, /<title>(.*?)<\/title>/i);
  const h1 = extractFirst(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!canonical) failures.push(`missing canonical: ${page.output}`);
  if (!title) failures.push(`missing title: ${page.output}`);
  if (!h1) failures.push(`missing h1: ${page.output}`);
  if (page.layout !== 'redirect' && page.output.startsWith('removalists-') && wordCount(stripTags(html)) < 650) {
    failures.push(`thin suburb page: ${page.output}`);
  }
  if (page.layout !== 'redirect' && generatedSuburbOutputs.has(normalizeOutput(page.output)) && wordCount(stripTags(html)) < 700) {
    failures.push(`thin generated suburb page: ${page.output}`);
  }
  if (page.layout !== 'redirect' && generatedCommercialOutputs.has(normalizeOutput(page.output)) && wordCount(stripTags(html)) < 550) {
    failures.push(`thin generated money page: ${page.output}`);
  }
  if (page.layout !== 'redirect' && page.output.startsWith('adelaide-moving-guides/') && wordCount(stripTags(html)) < 450) {
    failures.push(`thin guide page: ${page.output}`);
  }
  if (page.robots?.includes('noindex') && !page.output.includes('seo-v4/overview')) {
    continue;
  }
  if (page.canonical && canonical && canonical !== page.canonical) {
    failures.push(`canonical mismatch: ${page.output}`);
  }
}

validateInternalLinkGraph(graph, pages, redirectAudit, failures, warnings);
validateGeneratedSuburbModules(pages, htmlMap, failures);
validateImageReferences(htmlMap, failures);
validateSchemaIds(htmlMap, failures);
validateSuburbDatasetSlugs(getSuburbDataset(), generatedPages, failures);
validateRedirects(redirectAudit, failures);

const coverage = getRouteCoverageReport();
if (coverage.length !== generatedPages.filter((page) => page.generatedKind === 'suburb').length) {
  failures.push('route coverage count mismatch');
}

const robots = await readFile(path.join(distRoot, 'robots.txt'), 'utf8').catch(() => '');
if (!robots.includes(`Sitemap: ${seoConfig.siteUrl}/sitemap.xml`)) failures.push('robots missing canonical sitemap reference');

const sitemapFiles = ['sitemap.xml', 'sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml'];
const sitemapXmlByName = new Map();
// sitemap.xml is the single sitemap index; sitemap-index.xml is a retired alias served by a 301 in vercel.json.
if (await readFile(path.join(distRoot, 'sitemap-index.xml'), 'utf8').catch(() => '')) {
  failures.push('sitemap-index.xml must not be emitted (sitemap.xml is the single index)');
}
for (const file of sitemapFiles) {
  const xml = await readFile(path.join(distRoot, file), 'utf8').catch(() => '');
  if (!xml) failures.push(`missing sitemap file: ${file}`);
  sitemapXmlByName.set(file, xml);
}
const sitemapImagesXml = await readFile(path.join(distRoot, 'sitemap-images.xml'), 'utf8').catch(() => '');
if (!sitemapImagesXml) {
  failures.push('missing sitemap file: sitemap-images.xml');
} else {
  sitemapXmlByName.set('sitemap-images.xml', sitemapImagesXml);
}
validateSitemaps(pages, sitemapXmlByName, failures);
validateSitemapFinalUrls(sitemapXmlByName, htmlMap, redirectAudit, failures);
const sitemapSummary = summarizeSitemaps(sitemapXmlByName, pages);
validateSitemapSummary(sitemapSummary, failures);
validateStrictSeoCompletion(pages, htmlMap, failures);
reportMetadataWarnings(pages, htmlMap);

const uniqueFailures = [...new Set(failures)];
const uniqueWarnings = [...new Set(warnings)];

assert.equal(uniqueFailures.length, 0, uniqueFailures.join('\n'));
if (uniqueWarnings.length > 0) {
  console.log(`seo validation warnings:\n- ${uniqueWarnings.join('\n- ')}`);
}
console.log('bad pages = 0');
console.log(`sitemap summary = ${JSON.stringify(sitemapSummary)}`);
console.log(`seo validation passed for ${pages.length} pages`);

async function collectHtmlFiles(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const rel = path.posix.join(prefix.replace(/\\/g, '/'), entry.name);
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...await collectHtmlFiles(abs, rel));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(rel.replace(/\\/g, '/'));
    }
  }
  return out;
}

function extractFirst(text = '', pattern) {
  const match = text.match(pattern);
  return match?.[1] || '';
}

function stripTags(text = '') {
  return text.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

function wordCount(text = '') {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function checkDuplicateMeta(label, getter, failuresList) {
  const seen = new Map();
  for (const page of pages) {
    if (page.layout === 'redirect') continue;
    const value = getter(page.output);
    if (!value) continue;
    if (seen.has(value) && seen.get(value) !== page.output) {
      failuresList.push(`duplicate ${label}: ${value}`);
    } else {
      seen.set(value, page.output);
    }
  }
}

function buildInternalLinkGraph(htmlMap, routeByOutputMap) {
  const graph = new Map();

  for (const [output, html] of htmlMap.entries()) {
    const source = normalizeOutput(output);
    const links = extractInternalLinks(html);
    const contentLinks = extractInternalLinks(extractMainContent(html));

    graph.set(source, {
      outbound: links,
      contentOutbound: contentLinks,
      inbound: [],
      page: routeByOutputMap.get(source),
    });
  }

  for (const [source, node] of graph.entries()) {
    for (const link of node.outbound) {
      if (!link.target) continue;
      const targetNode = graph.get(link.target);
      if (targetNode) {
        targetNode.inbound.push({ source, text: link.text, href: link.href });
      }
    }
  }

  return graph;
}

function validateInternalLinkGraph(graph, pagesList, redirectAuditState, failuresList, warningsList) {
  for (const page of pagesList) {
    const source = normalizeOutput(page.output);
    const node = graph.get(source);
    if (!node) continue;

    const outgoingTargets = node.contentOutbound.map((link) => link.target).filter(Boolean);
    const uniqueOutgoingTargets = new Set(outgoingTargets);
    const internalOutboundCount = uniqueOutgoingTargets.size;
    const internalInboundCount = node.inbound.length;

    for (const link of node.contentOutbound) {
      if (!link.target) continue;
      if (redirectAuditState.redirectOutputs.has(link.target)) {
        failuresList.push(`internal link to redirect page: ${page.output} -> ${link.href}`);
      }
      const redirectDestination = resolveRedirectDestination(link.href, redirectAuditState);
      if (redirectDestination) {
        failuresList.push(`internal link to redirected URL: ${page.output} -> ${link.href} -> ${redirectDestination}`);
      }
      if (!graph.has(link.target)) {
        failuresList.push(`broken internal link: ${page.output} -> ${link.href}`);
      }
    }

    if (page.output.startsWith('removalists-') && internalOutboundCount < 3) {
      warningsList.push(`suburb page underlinked outbound: ${page.output}`);
    }
    if (page.output.startsWith('adelaide-moving-guides/') && internalOutboundCount < 3) {
      warningsList.push(`guide page underlinked outbound: ${page.output}`);
    }
    if (page.output === 'index.html' && internalOutboundCount < 4) {
      warningsList.push('homepage outbound links too sparse');
    }
    const repeatedAnchors = findSpammyRepeatedAnchors(node.contentOutbound);
    if (repeatedAnchors.length > 0) {
      warningsList.push(`repetitive anchor pattern: ${page.output}`);
    }
  }

  const missingInbound = pagesList.filter((page) => {
    if (page.output === 'index.html') return false;
    if (page.robots?.includes('noindex')) return false;
    const node = graph.get(normalizeOutput(page.output));
    return node && node.inbound.length === 0;
  });

  for (const page of missingInbound) {
    warningsList.push(`orphan page detected: ${page.output}`);
  }
}

function findSpammyRepeatedAnchors(links) {
  const counts = new Map();
  for (const { text, target } of links) {
    if (!text) continue;
    const key = text.toLowerCase();
    if (!counts.has(key)) {
      counts.set(key, new Set());
    }
    counts.get(key).add(target);
  }
  return [...counts.entries()]
    .filter(([text, targets]) => text.length > 6 && targets.size >= 3)
    .map(([text]) => text);
}

function normalizeOutput(output) {
  return String(output).replace(/\\/g, '/');
}

function isInternalHref(href) {
  return href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/#') && !href.startsWith('/tel:');
}

function normalizeHrefToOutput(href) {
  if (!isInternalHref(href)) return '';
  if (href === '/') return 'index.html';
  const clean = href.split('#')[0].split('?')[0];
  if (clean.endsWith('/')) return `${clean.slice(1)}index.html`;
  const withLeading = clean.startsWith('/') ? clean.slice(1) : clean;
  if (!withLeading) return 'index.html';
  if (withLeading.endsWith('.html')) return withLeading;
  return `${withLeading}/index.html`;
}

function extractInternalLinks(html = '') {
  return [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => {
      const href = match[1];
      const text = stripTags(match[2]).replace(/\s+/g, ' ').trim();
      return { href, text, target: normalizeHrefToOutput(href) };
    })
    .filter((link) => isInternalHref(link.href));
}

function extractMainContent(html = '') {
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  if (mainMatch) {
    return mainMatch[0];
  }

  return html
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ');
}

function validateGeneratedSuburbModules(pagesList, htmlMap, failuresList) {
  const expectedModules = [
    'hero-title',
    'local-intro',
    'local-service-summary',
    'logistics-access',
    'move-types',
    'nearby-suburbs',
    'related-services',
    'related-guides',
    'suburb-faq',
    'bottom-cta',
  ];

  for (const page of pagesList) {
    if (page.generatedKind !== 'suburb') continue;

    const html = htmlMap.get(normalizeOutput(page.output)) || '';
    const requiredModules = ['removalists-hyde-park/index.html', 'removalists-unley-park/index.html', 'removalists-toorak-gardens/index.html', 'removalists-andrews-farm/index.html', 'removalists-gawler/index.html', 'removalists-mount-barker/index.html', 'removalists-grange/index.html', 'removalists-west-beach/index.html', ...['golden-grove', 'modbury', 'tea-tree-gully', 'henley-beach', 'henley-beach-south', 'semaphore', 'st-peters', 'walkerville', 'linden-park', 'mawson-lakes', 'prospect', 'munno-para', 'elizabeth', 'salisbury'].map((slug) => `removalists-${slug}/index.html`)].includes(normalizeOutput(page.output))
      ? ['hero-title', 'local-intro', 'logistics-access', 'related-services', 'suburb-faq', 'bottom-cta']
      : expectedModules;
    for (const moduleName of requiredModules) {
      if (!html.includes(`data-generated-module="${moduleName}"`)) {
        failuresList.push(`missing generated suburb module: ${page.output} -> ${moduleName}`);
      }
    }

    for (const ctaName of ['top', 'bottom']) {
      if (!html.includes(`data-generated-cta="${ctaName}"`)) {
        failuresList.push(`missing generated suburb cta: ${page.output} -> ${ctaName}`);
      }
    }
  }
}

function validateImageReferences(htmlMap, failuresList) {
  for (const [output, html] of htmlMap.entries()) {
    const imageRefs = [
      ...extractHtmlImageRefs(html),
      ...extractMetaImageRefs(html),
    ];

    for (const href of imageRefs) {
      if (!shouldValidateAssetHref(href)) continue;
      const assetPath = normalizeAssetHrefToDistPath(href);
      if (!assetPath) continue;
      if (!htmlMap.has(assetPath) && !assetExistsOnDisk(assetPath)) {
        failuresList.push(`missing image asset: ${output} -> ${href}`);
      }
    }
  }
}

function validateSchemaIds(htmlMap, failuresList) {
  for (const [output, html] of htmlMap.entries()) {
    const ids = [];
    for (const block of extractJsonLdBlocks(html)) {
      try {
        const parsed = JSON.parse(block);
        collectSchemaIds(parsed, ids);
      } catch {
        failuresList.push(`invalid json-ld: ${output}`);
      }
    }

    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) {
        failuresList.push(`duplicate schema id on page: ${output} -> ${id}`);
      }
      seen.add(id);
    }
  }
}

function validateSuburbDatasetSlugs(suburbDataset, generatedPagesList, failuresList) {
  const allowedSlugMismatches = new Map([
    ['victor-harbor-road', 'victor-harbor-road-corridor'],
  ]);

  for (const { slug, suburb } of suburbDataset) {
    const expected = slugify(suburb);
    if (allowedSlugMismatches.get(slug) === expected) {
      continue;
    }
    if (slug !== expected) {
      failuresList.push(`bad suburb slug: ${slug} -> ${suburb}`);
    }
  }

  if (suburbDataset.some(({ slug }) => slug === 'semore')) {
    failuresList.push('legacy semore slug still present in suburb dataset');
  }

  if (generatedPagesList.some((page) => normalizeOutput(page.output) === 'removalists-semore/index.html' && page.generatedKind === 'suburb')) {
    failuresList.push('legacy semore suburb page still generated');
  }
}

function buildRedirectAudit(pagesList, vercelConfigValue) {
  const routeByPath = new Map();
  const indexablePaths = new Set();
  const redirectOutputs = new Set();
  const redirectPaths = new Map();

  for (const page of pagesList) {
    const output = normalizeOutput(page.output);
    const routePath = outputToPath(output);
    routeByPath.set(routePath, page);

    if (page.layout === 'redirect') {
      redirectOutputs.add(output);
      redirectPaths.set(routePath, page.canonical || '');
    } else if (isStrictSeoIndexablePage(page) || (!String(page.robots || '').toLowerCase().includes('noindex') && !['404.html', 'thank-you.html', 'thank-you/index.html'].includes(output))) {
      indexablePaths.add(routePath);
    }
  }

  const vercelRedirects = Array.isArray(vercelConfigValue.redirects) ? vercelConfigValue.redirects : [];
  const exactRedirects = new Map();
  const patternRedirects = [];

  for (const redirect of vercelRedirects) {
    const source = normalizeRedirectPath(redirect.source || '');
    const destination = normalizeRedirectDestination(redirect.destination || '');
    if (!source || !destination) continue;

    const entry = { source, destination, redirect };
    if (isStaticRedirectSource(source)) {
      exactRedirects.set(source, entry);
    } else {
      patternRedirects.push(entry);
    }
  }

  return {
    routeByPath,
    indexablePaths,
    redirectOutputs,
    redirectPaths,
    exactRedirects,
    patternRedirects,
    vercelRedirects,
  };
}

function validateRedirects(redirectAuditState, failuresList) {
  const seenSources = new Set();
  for (const redirect of redirectAuditState.vercelRedirects) {
    const source = normalizeRedirectPath(redirect.source || '');
    const destination = normalizeRedirectDestination(redirect.destination || '');

    if (!source || !destination) {
      failuresList.push(`malformed redirect rule: ${JSON.stringify(redirect)}`);
      continue;
    }
    const hostCondition = Array.isArray(redirect.has)
      ? redirect.has
        .filter((condition) => condition && condition.type === 'host')
        .map((condition) => String(condition.value || '').toLowerCase())
        .sort()
        .join(',')
      : '';
    const sourceKey = `${source}|${hostCondition}`;
    if (seenSources.has(sourceKey)) {
      failuresList.push(`duplicate redirect source: ${source}`);
    }
    seenSources.add(sourceKey);

    if (source === destination) {
      failuresList.push(`redirect loop: ${source}`);
    }
    // Path redirects need an absolute canonical destination: a relative one keeps a legacy-host request on the legacy host,
    // so it takes a second hop through the wildcard host rule before reaching the final URL.
    if (!hostCondition && !String(redirect.destination || '').startsWith('https://zqremovalsadelaide.com.au/')) {
      failuresList.push(`path redirect must use an absolute canonical destination (single hop for legacy hosts): ${source} -> ${redirect.destination}`);
    }
    if (/https?:\/\/(?:www\.)?zqremovals\.au(?:\/|$)/i.test(destination)
      || /https?:\/\/www\.zqremovalsadelaide\.com\.au(?:\/|$)/i.test(destination)
      || /https?:\/\/[^/]+\.vercel\.app(?:\/|$)/i.test(destination)) {
      failuresList.push(`redirect destination uses a non-canonical host: ${source} -> ${destination}`);
    }
    if (!(destination.endsWith('$1') || destination.endsWith(':path*')) && !hasCanonicalTrailingSlash(destination)) {
      failuresList.push(`redirect destination missing trailing slash: ${source} -> ${destination}`);
    }

    const destinationPath = destinationToPath(destination);
    if (destinationPath && redirectAuditState.exactRedirects.has(destinationPath)) {
      failuresList.push(`redirect chain: ${source} -> ${destination}`);
    }
    if (destinationPath && redirectAuditState.redirectPaths.has(destinationPath)) {
      failuresList.push(`redirect points to redirect page: ${source} -> ${destination}`);
    }
  }

  // A wildcard host-scoped redirect (e.g. legacy-domain -> canonical-domain,
  // same path) shadows every path-specific rule that comes after it in the
  // array, because Vercel applies the first matching rule. That produces a
  // silent two-hop chain for any consolidated URL that also happens to be a
  // valid legacy-domain path: old-domain/slug -> new-domain/slug -> new-domain/final.
  // Static per-path chain detection above can't see this because the
  // wildcard rule's destination is a template ("/:path*"), not a concrete
  // path. Guard against it directly: every wildcard host rule must sort
  // after all exact-path rules.
  let sawWildcardHostRule = false;
  for (const redirect of redirectAuditState.vercelRedirects) {
    const source = String(redirect.source || '');
    const hasHostCondition = Array.isArray(redirect.has)
      && redirect.has.some((condition) => condition && condition.type === 'host');
    const isWildcardSource = /[:*(]/.test(source);
    if (hasHostCondition && isWildcardSource) {
      sawWildcardHostRule = true;
      continue;
    }
    if (sawWildcardHostRule && !hasHostCondition) {
      failuresList.push(
        `redirect ordering hazard: path rule "${source}" is declared after a wildcard host redirect and will never be reached for legacy-host requests (causes a two-hop chain)`,
      );
    }
  }

  for (const [source, destination] of redirectAuditState.redirectPaths.entries()) {
    if (!destination) {
      failuresList.push(`redirect page missing canonical destination: ${source}`);
      continue;
    }
    if (/https?:\/\/(?:www\.)?zqremovals\.au(?:\/|$)/i.test(destination)
      || /https?:\/\/www\.zqremovalsadelaide\.com\.au(?:\/|$)/i.test(destination)
      || /https?:\/\/[^/]+\.vercel\.app(?:\/|$)/i.test(destination)) {
      failuresList.push(`redirect page destination uses a non-canonical host: ${source} -> ${destination}`);
    }
    if (!hasCanonicalTrailingSlash(destination)) {
      failuresList.push(`redirect page destination missing trailing slash: ${source} -> ${destination}`);
    }
    const destinationPath = destinationToPath(destination);
    if (destinationPath && redirectAuditState.redirectPaths.has(destinationPath)) {
      failuresList.push(`redirect page chain: ${source} -> ${destination}`);
    }
  }
}

function validateSitemaps(pagesList, sitemapXmlByName, failuresList) {
  const indexedLocs = new Set();
  for (const name of ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml']) {
    for (const loc of extractSitemapLocs(sitemapXmlByName.get(name) || '')) {
      indexedLocs.add(loc);
    }
  }

  for (const page of pagesList) {
    const shouldBeExcluded =
      page.layout === 'redirect' ||
      String(page.robots || '').toLowerCase().includes('noindex') ||
      page.output === '404.html' ||
      page.output === 'thank-you.html' ||
      page.output.startsWith('premium-moving-concepts/');

    if (shouldBeExcluded && indexedLocs.has(outputToAbsoluteUrl(page.output))) {
      failuresList.push(`bad sitemap inclusion: ${page.output}`);
    }
  }

  if ([...indexedLocs].some((loc) => loc.includes('/removalists-semore/'))) {
    failuresList.push('bad sitemap inclusion: legacy semore route');
  }

  const imageLocs = extractSitemapLocs(sitemapXmlByName.get('sitemap-images.xml') || '');
  for (const loc of imageLocs) {
    if (!shouldValidateAssetHref(loc)) continue;
    if (!loc.includes('/media/') && !loc.endsWith('.webp') && !loc.endsWith('.png') && !loc.endsWith('.jpg') && !loc.endsWith('.jpeg') && !loc.endsWith('.svg')) {
      continue;
    }
    const assetPath = normalizeAssetHrefToDistPath(loc);
    if (assetPath && !assetExistsOnDisk(assetPath)) {
      failuresList.push(`image sitemap missing asset: ${loc}`);
    }
  }
}

function validateSitemapFinalUrls(sitemapXmlByName, htmlMap, redirectAuditState, failuresList) {
  const indexedLocs = ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml']
    .flatMap((name) => extractSitemapLocs(sitemapXmlByName.get(name) || ''));
  const seenLocs = new Set();

  for (const loc of indexedLocs) {
    const parsed = parseCanonicalUrl(loc);
    if (!parsed) {
      failuresList.push(`malformed sitemap URL: ${loc}`);
      continue;
    }
    if (parsed.origin !== seoConfig.siteUrl) {
      failuresList.push(`non-apex sitemap URL: ${loc}`);
    }
    if (parsed.pathname !== '/' && !parsed.pathname.endsWith('/')) {
      failuresList.push(`sitemap URL missing trailing slash: ${loc}`);
    }
    if (parsed.pathname.includes('//')) {
      failuresList.push(`malformed sitemap path: ${loc}`);
    }
    if (seenLocs.has(loc)) {
      failuresList.push(`duplicate sitemap URL: ${loc}`);
    }
    seenLocs.add(loc);

    const output = normalizeHrefToOutput(parsed.pathname);
    if (!htmlMap.has(output)) {
      failuresList.push(`sitemap URL has no generated 200 output: ${loc}`);
    }
    if (redirectAuditState.redirectOutputs.has(output) || redirectAuditState.redirectPaths.has(parsed.pathname)) {
      failuresList.push(`sitemap URL points to redirect page: ${loc}`);
    }
    const destination = resolveRedirectDestination(parsed.pathname, redirectAuditState);
    if (destination) {
      failuresList.push(`sitemap URL redirects: ${loc} -> ${destination}`);
    }
  }
}

function summarizeSitemaps(sitemapXmlByName, pagesList) {
  const pageSitemapNames = ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml'];
  const sitemapCounts = {};
  for (const name of pageSitemapNames) {
    sitemapCounts[name] = extractSitemapLocs(sitemapXmlByName.get(name) || '').length;
  }
  const pageUrlCount = pageSitemapNames
    .flatMap((name) => extractSitemapLocs(sitemapXmlByName.get(name) || ''))
    .length;
  const imageUrlCount = extractSitemapLocs(sitemapXmlByName.get('sitemap-images.xml') || '').length;
  const indexSitemapCount = extractSitemapLocs(sitemapXmlByName.get('sitemap.xml') || '').length;

  const redirectExclusions = pagesList.filter((p) => p.layout === 'redirect').length;
  const noindexExclusions = pagesList.filter((p) =>
    p.layout !== 'redirect' && (
      String(p.robots || '').toLowerCase().includes('noindex') ||
      p.output === '404.html' ||
      p.output === 'thank-you.html' ||
      p.output.startsWith('premium-moving-concepts/')
    )
  ).length;

  return {
    indexSitemaps: indexSitemapCount,
    pageUrls: pageUrlCount,
    imageUrls: imageUrlCount,
    sitemapCounts,
    noindexExclusions,
    redirectExclusions,
  };
}

function validateSitemapSummary(summary, failuresList) {
  if (summary.indexSitemaps < 4) {
    failuresList.push(`sitemap index too small: ${summary.indexSitemaps}`);
  }
  if (summary.pageUrls < 1) {
    failuresList.push('sitemap page url count is zero');
  }
  if (summary.imageUrls < 1) {
    failuresList.push('sitemap image url count is zero');
  }
}

function reportMetadataWarnings(pagesList, htmlMap) {
  const warnings = [];

  for (const page of pagesList) {
    if (!isStrictSeoIndexablePage(page)) continue;

    const html = htmlMap.get(normalizeOutput(page.output)) || '';
    const title = extractFirst(html, /<title>(.*?)<\/title>/i).replace(/\s+/g, ' ').trim();
    const description = extractFirst(html, /<meta name="description" content="([^"]+)"/i).replace(/\s+/g, ' ').trim();

    if (title.length > 65 || description.length < 120 || description.length > 165) {
      warnings.push(`${page.output} title=${title.length} description=${description.length}`);
    }
  }

  if (warnings.length > 0) {
    console.log(`metadata warnings = ${warnings.length}`);
    for (const warning of warnings) {
      console.log(`- ${warning}`);
    }
  }
}

function validateStrictSeoCompletion(pagesList, htmlMap, failuresList) {
  const seenTitles = new Map();
  const seenDescriptions = new Map();
  const seenH1 = new Map();
  const badPages = [];

  for (const page of pagesList) {
    if (!isStrictSeoIndexablePage(page)) continue;

    const html = htmlMap.get(normalizeOutput(page.output)) || '';
    const reasons = [];
    const h1s = extractH1s(html);
    const title = extractFirst(html, /<title>(.*?)<\/title>/i).replace(/\s+/g, ' ').trim();
    const description = extractFirst(html, /<meta name="description" content="([^"]+)"/i).replace(/\s+/g, ' ').trim();

    if (h1s.length !== 1) {
      reasons.push(`h1 count ${h1s.length}`);
    }
    if (!title) {
      reasons.push('missing title');
    } else if (seenTitles.has(title) && seenTitles.get(title) !== page.output) {
      reasons.push(`duplicate title with ${seenTitles.get(title)}`);
    } else {
      seenTitles.set(title, page.output);
    }
    if (!description) {
      reasons.push('missing meta description');
    } else if (seenDescriptions.has(description) && seenDescriptions.get(description) !== page.output) {
      reasons.push(`duplicate meta description with ${seenDescriptions.get(description)}`);
    } else {
      seenDescriptions.set(description, page.output);
    }
    if (h1s[0]) {
      if (seenH1.has(h1s[0]) && seenH1.get(h1s[0]) !== page.output) {
        reasons.push(`duplicate h1 with ${seenH1.get(h1s[0])}`);
      } else {
        seenH1.set(h1s[0], page.output);
      }
    }

    const guidePage = isStrictSeoGuidePage(page);
    const commercialPage = isStrictSeoCommercialPage(page);
    const pageWords = wordCount(stripTags(html));

    if (guidePage && pageWords < 1200) {
      reasons.push(`guide words ${pageWords}`);
    }
    if (commercialPage && pageWords < 800) {
      reasons.push(`commercial words ${pageWords}`);
    }

    if (guidePage || commercialPage) {
      const outboundLinks = extractInternalLinks(html).filter((link) => link.target && link.target !== normalizeOutput(page.output));
      const serviceLinks = new Set(outboundLinks.filter((link) => isStrictSeoServiceTarget(link.target)).map((link) => link.target));
      const suburbLinks = new Set(outboundLinks.filter((link) => isStrictSeoSuburbTarget(link.target)).map((link) => link.target));
      const guideLinks = new Set(outboundLinks.filter((link) => isStrictSeoGuideTarget(link.target)).map((link) => link.target));

      if (serviceLinks.size < 3) {
        reasons.push(`service links ${serviceLinks.size}`);
      }
      if (suburbLinks.size < 4) {
        reasons.push(`suburb links ${suburbLinks.size}`);
      }
      if (guideLinks.size < 2) {
        reasons.push(`guide links ${guideLinks.size}`);
      }
      if (!hasStrictSeoCta(html)) {
        reasons.push('missing CTA');
      }
      if (normalizeOutput(page.output) !== 'removalists-queens-park/index.html' && !hasStrictSeoFaq(html)) {
        reasons.push('missing FAQ');
      }
      if (extractJsonLdBlocks(html).length === 0) {
        reasons.push('missing JSON-LD');
      }
    }

    if (reasons.length > 0) {
      badPages.push(`${page.output}: ${reasons.join('; ')}`);
    }
  }

  if (badPages.length > 0) {
    failuresList.push(`bad pages = ${badPages.length}`);
    failuresList.push(...badPages.map((page) => `strict seo failed: ${page}`));
  }
}

function isStrictSeoIndexablePage(page) {
  if (page.layout === 'redirect') return false;
  if (String(page.robots || '').toLowerCase().includes('noindex')) return false;
  if (['404.html', 'thank-you.html', 'privacy-policy/index.html', 'terms-and-conditions/index.html', 'seo-v4/overview/index.html'].includes(page.output)) {
    return false;
  }
  return !String(page.output || '').startsWith('premium-moving-concepts/');
}

function isStrictSeoGuidePage(page) {
  const output = normalizeOutput(page.output);
  return page.generatedKind === 'guide' || output.startsWith('adelaide-moving-guides/') || output.startsWith('guides/');
}

function isStrictSeoCommercialPage(page) {
  const output = normalizeOutput(page.output);
  return isStrictSeoIndexablePage(page) &&
    !isStrictSeoGuidePage(page) &&
    (
      page.generatedKind === 'commercial' ||
      page.generatedKind === 'suburb' ||
      page.generatedKind === 'interstate-route' ||
      output === 'index.html' ||
      output.startsWith('services/') ||
      output.startsWith('removalists-') ||
      output.includes('removalist') ||
      output.includes('moving-quotes') ||
      output.endsWith('-removals-adelaide/index.html')
    );
}

function isStrictSeoServiceTarget(target = '') {
  return new Set([
    ...zqServiceSitemapOutputs,
    'services/local-removals-adelaide/index.html',
    'services/furniture-removals-adelaide/index.html',
    'services/office-removals-adelaide/index.html',
    'services/interstate-removals-adelaide/index.html',
    'services/house-removals-adelaide/index.html',
    'services/apartment-removals-adelaide/index.html',
    'services/packing-services-adelaide/index.html',
    'local-removals-adelaide/index.html',
    'furniture-removalists-adelaide/index.html',
    'office-removals-adelaide/index.html',
    'interstate-removalists-adelaide/index.html',
    'interstate-removals-adelaide/index.html',
    'packing-services-adelaide/index.html',
    'house-removals-adelaide/index.html',
    'apartment-removalists-adelaide/index.html',
    'cheap-removalists-adelaide/index.html',
    'affordable-removalists-adelaide/index.html',
    'removalist-cost-adelaide/index.html',
    'moving-quotes-adelaide/index.html',
    'same-day-removalists-adelaide/index.html',
    'last-minute-removalists-adelaide/index.html',
    'office-relocation-adelaide/index.html',
    'fixed-price-removalists-adelaide/index.html',
    'budget-removalists-adelaide/index.html',
  ]).has(target);
}

function isStrictSeoSuburbTarget(target = '') {
  return target.startsWith('removalists-') &&
    !target.includes('adelaide-quote') &&
    ![
      'removalists-adelaide/index.html',
      'removalists-northern-adelaide/index.html',
      'removalists-southern-adelaide/index.html',
    ].includes(target);
}

function isStrictSeoGuideTarget(target = '') {
  return target.startsWith('adelaide-moving-guides/') || target.startsWith('guides/');
}

function hasStrictSeoCta(html = '') {
  return html.includes('/contact-us/#quote-form') || html.includes('tel:0433 819 989') || /data-generated-cta|data-cta/i.test(html);
}

function hasStrictSeoFaq(html = '') {
  return /class="[^"]*\bfaq-item\b/i.test(html) || /class="[^"]*\bfaq-list\b/i.test(html);
}

function extractH1s(html = '') {
  return [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
    .map((match) => stripTags(match[1]).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function extractHtmlImageRefs(html = '') {
  return [...html.matchAll(/<img[^>]*src="([^"]+)"/gi)].map((match) => match[1]);
}

function extractMetaImageRefs(html = '') {
  return [...html.matchAll(/<(?:meta|link)[^>]*(?:content|href)="([^"]+\.(?:png|jpg|jpeg|webp|svg))"/gi)].map((match) => match[1]);
}

function extractJsonLdBlocks(html = '') {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((match) => match[1].trim());
}

function collectSchemaIds(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectSchemaIds(item, out);
    return;
  }

  const keys = Object.keys(node);
  const isReferenceOnly = keys.length === 1 && keys[0] === '@id';

  if (typeof node['@id'] === 'string' && !isReferenceOnly) {
    out.push(node['@id']);
  }

  for (const value of Object.values(node)) {
    collectSchemaIds(value, out);
  }
}

function extractSitemapLocs(xml = '') {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => match[1]);
}

function normalizeAssetHrefToDistPath(href = '') {
  const clean = normalizeAssetHref(href);
  if (!clean || clean === '/' || clean.endsWith('/')) {
    return '';
  }
  return clean.slice(1).replace(/\//g, path.sep);
}

function shouldValidateAssetHref(href = '') {
  return /\/media\//i.test(href) || /\/(brand-logo\.webp|zq-removals-social-share\.webp)$/i.test(href);
}

function normalizeAssetHref(href = '') {
  const clean = decodeURIComponent(String(href).split('#')[0].split('?')[0].trim());
  if (!clean) return '';
  if (clean.startsWith(`${seoConfig.siteUrl}/`)) {
    return clean.slice(seoConfig.siteUrl.length);
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return '';
  }
  if (!clean.startsWith('/') || clean.startsWith('//')) {
    return '';
  }
  return clean;
}

function assetExistsOnDisk(relativePath) {
  return existsSync(path.join(distRoot, relativePath));
}

function slugify(value = '') {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function outputToAbsoluteUrl(output = '') {
  const normalized = normalizeOutput(output);
  if (normalized === 'index.html') {
    return `${seoConfig.siteUrl}/`;
  }
  if (normalized.endsWith('/index.html')) {
    return `${seoConfig.siteUrl}/${normalized.replace(/\/index\.html$/, '/')}`;
  }
  return `${seoConfig.siteUrl}/${normalized}`;
}

function outputToPath(output = '') {
  const normalized = normalizeOutput(output);
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.replace(/\/index\.html$/, '/')}`;
  if (normalized.endsWith('.html')) return `/${normalized}`;
  return `/${normalized.replace(/^\/+/, '')}`;
}

function parseCanonicalUrl(value = '') {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function normalizeRedirectPath(value = '') {
  const clean = String(value).trim();
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    const parsed = parseCanonicalUrl(clean);
    return parsed ? parsed.pathname : '';
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

function normalizeRedirectDestination(value = '') {
  const clean = String(value).trim();
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

function isStaticRedirectSource(source = '') {
  return !/[()*:]/.test(source);
}

function destinationToPath(destination = '') {
  const clean = normalizeRedirectDestination(destination);
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    const parsed = parseCanonicalUrl(clean);
    return parsed ? parsed.pathname : '';
  }
  if (!clean.startsWith('/')) return '';
  return clean;
}

function hasCanonicalTrailingSlash(destination = '') {
  const pathName = destinationToPath(destination);
  if (!pathName) return true;
  if (pathName === '/') return true;
  if (path.extname(pathName)) return true;
  if (pathName.includes(':') || pathName.includes('*')) return true;
  return pathName.endsWith('/');
}

function resolveRedirectDestination(href = '', redirectAuditState) {
  if (!isInternalHref(href)) return '';
  const cleanPath = normalizeRedirectPath(href.split('#')[0].split('?')[0]);
  if (!cleanPath) return '';

  const exact = redirectAuditState.exactRedirects.get(cleanPath);
  if (exact) return exact.destination;

  const output = normalizeHrefToOutput(cleanPath);
  if (redirectAuditState.redirectOutputs.has(output)) {
    return redirectAuditState.redirectPaths.get(cleanPath) || 'redirect page';
  }

  return '';
}
