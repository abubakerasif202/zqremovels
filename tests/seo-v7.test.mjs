import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { businessIdentity } from '../site-src/data/business.mjs';
import { readVercelConfig } from './helpers/vercel-config.mjs';

const root = process.cwd();
const distDir = path.join(root, 'site-dist');
const canonicalHost = 'https://zqremovalsadelaide.com.au';
const expectedAbn = businessIdentity.abn.formatted;

const v7Docs = [
  'docs/trust-signals-v7-implementation-plan.md',
  'docs/seo-v7-roadmap-from-audit.md',
  'docs/hyperlocal-suburb-framework-v7.md',
  'docs/interstate-route-expansion-v7.md',
  'docs/aeo-ai-overview-formatting-v7.md',
  'docs/office-removals-b2b-v7.md',
];

// Surviving interstate route pages (long-tail NSW variants consolidated into the
// interstate hub by the GSC route cleanup).
const routeSlugs = [
  'adelaide-to-sydney-removalists',
  'adelaide-to-melbourne-removalists',
];

test.before(async () => {
  const buildUrl = pathToFileURL(path.join(root, 'scripts', 'build-site.mjs')).href;
  await import(`${buildUrl}?seoV7=${Date.now()}`);
});

test('seo v7 docs exist and encode the unsafe-claim rules', () => {
  for (const file of v7Docs) {
    assert.ok(existsSync(path.join(root, file)), `${file} missing`);
    assert.ok(readFileSync(path.join(root, file), 'utf8').length > 100, `${file} too thin`);
  }

  const trustDoc = readFileSync(path.join(root, 'docs/trust-signals-v7-implementation-plan.md'), 'utf8');
  assert.match(trustDoc, /Do not invent an ABN/i);
  assert.match(trustDoc, /Do not invent insurance provider/i);
  assert.match(trustDoc, /Do not invent AFRA accreditation/i);

  const hyperlocalDoc = readFileSync(path.join(root, 'docs/hyperlocal-suburb-framework-v7.md'), 'utf8');
  assert.match(hyperlocalDoc, /council/i);
  assert.match(hyperlocalDoc, /road/i);
  assert.match(hyperlocalDoc, /access/i);
  assert.match(hyperlocalDoc, /parking/i);
});

test('confirmed ABN is visible in footer, contact, about, and MovingCompany schema', () => {
  const footerSource = readFileSync(path.join(root, 'site-src', 'partials', 'footer.html'), 'utf8');
  const about = readDist(path.join('about', 'index.html'));
  const contact = readDist(path.join('contact-us', 'index.html'));
  const homepage = readDist('index.html');

  assert.match(footerSource, /ABN \{\{business\.abn\}\}/);
  for (const html of [about, contact, homepage]) {
    assert.match(html, new RegExp(`ABN ${expectedAbn.replace(/\s/g, '\\s')}`));
  }

  const movingCompanyNodes = extractJsonLd(homepage)
    .flatMap(flattenJsonLdNodes)
    .filter((node) => nodeTypes(node).includes('MovingCompany'));
  assert.ok(movingCompanyNodes.length > 0, 'homepage missing MovingCompany schema');
  assert.ok(
    movingCompanyNodes.some((node) =>
      node.taxID === expectedAbn ||
      node.identifier?.value === expectedAbn ||
      JSON.stringify(node.identifier || '').includes(expectedAbn),
    ),
    'MovingCompany schema missing confirmed ABN value',
  );
});

test('seo v7 interstate route pages exist, are canonical, indexed, and avoid destination-office claims', () => {
  const sitemap = [
    readDist('sitemap-pages.xml'),
    readDist('sitemap-services.xml'),
    readDist('sitemap-suburbs.xml'),
    readDist('sitemap-guides.xml'),
  ].join('\n');

  for (const slug of routeSlugs) {
    const html = readDist(path.join(slug, 'index.html'));
    const main = extractMain(html);
    const types = schemaTypes(html);

    assert.match(html, new RegExp(`<link rel="canonical" href="${canonicalHost}/${slug}/"`), slug);
    assert.match(sitemap, new RegExp(`${canonicalHost}/${slug}/`), `${slug} missing from sitemap`);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, `${slug} h1 count`);
    assert.ok(hasVisibleFaqMarkup(main), `${slug} missing visible FAQ`);
    assert.match(main, /href="\/contact-us\/#quote-form"/, `${slug} missing quote CTA`);
    assert.ok(types.has('Service'), `${slug} missing Service schema`);
    assert.ok(types.has('BreadcrumbList'), `${slug} missing Breadcrumb schema`);
    assert.ok(types.has('FAQPage'), `${slug} missing FAQ schema`);
    assert.doesNotMatch(main, /\b(?:our|the|a)\s+(?:Sydney|NSW|Melbourne|VIC)\s+office\b/i, `${slug} destination office claim`);
    assert.doesNotMatch(main, /\bbased in\s+(?:Sydney|NSW|Melbourne|VIC)\b/i, `${slug} destination base claim`);
  }

});

test('priority interstate removals aliases redirect to removalists without sitemap cannibalization', () => {
  const pairs = [
    ['adelaide-to-sydney-removals', 'adelaide-to-sydney-removalists'],
    ['adelaide-to-melbourne-removals', 'adelaide-to-melbourne-removalists'],
  ];
  const sitemap = [
    readDist('sitemap-pages.xml'),
    readDist('sitemap-services.xml'),
    readDist('sitemap-suburbs.xml'),
    readDist('sitemap-guides.xml'),
  ].join('\n');
  const vercel = readVercelConfig(root);
  const redirects = vercel.redirects || [];
  const redirectSources = new Set(redirects.map((redirect) => redirect.source));

  for (const [aliasSlug, canonicalSlug] of pairs) {
    const aliasHtml = readDist(path.join(aliasSlug, 'index.html'));
    const canonicalHtml = readDist(path.join(canonicalSlug, 'index.html'));
    const canonicalUrl = `${canonicalHost}/${canonicalSlug}/`;
    const aliasUrl = `${canonicalHost}/${aliasSlug}/`;

    assert.match(canonicalHtml, new RegExp(`<link rel="canonical" href="${escapeRegex(canonicalUrl)}"`), canonicalSlug);
    assert.doesNotMatch(canonicalHtml, new RegExp(escapeRegex(aliasUrl)), `${canonicalSlug} leaks alias URL`);
    assert.match(aliasHtml, /<meta name="robots" content="noindex,follow"/i, `${aliasSlug} must be noindex redirect`);
    assert.match(aliasHtml, new RegExp(`<link rel="canonical" href="${escapeRegex(canonicalUrl)}"`), `${aliasSlug} canonical`);
    assert.match(aliasHtml, new RegExp(`<meta http-equiv="refresh" content="0; url=/${canonicalSlug}/"`), `${aliasSlug} refresh`);
    assert.doesNotMatch(sitemap, new RegExp(escapeRegex(aliasUrl)), `${aliasSlug} must not be in sitemap`);
    assert.equal((sitemap.match(new RegExp(escapeRegex(canonicalUrl), 'g')) || []).length, 1, `${canonicalSlug} sitemap count`);

    for (const source of [`/${aliasSlug}`, `/${aliasSlug}/`, `/${aliasSlug}/index.html`, `/${aliasSlug}.html`]) {
      const redirect = redirects.find((candidate) => candidate.source === source);
      assert.ok(redirect, `missing redirect for ${source}`);
      assert.equal(redirect.destination, `/${canonicalSlug}/`, `${source} destination`);
      assert.equal(redirect.permanent, true, `${source} must be permanent`);
      assert.equal(redirectSources.has(redirect.destination), false, `${source} chains through ${redirect.destination}`);
    }
  }
});

test('route pages include the required service, quote, price, guide, and contact links', () => {
  for (const slug of routeSlugs) {
    const html = readDist(path.join(slug, 'index.html'));
    for (const href of [
      '/interstate-removals-adelaide/',
      '/removalists-adelaide-prices/',
      '/contact-us/#quote-form',
    ]) {
      assert.match(html, new RegExp(`href="${escapeRegex(href)}"`), `${slug} missing ${href}`);
    }
    assert.match(html, /href="\/adelaide-moving-guides\//, `${slug} missing a guide link`);
  }
});

test('office removals page includes b2b planning terms without unsupported credentials', () => {
  const office = readDist(path.join('office-removals-adelaide', 'index.html'));
  for (const pattern of [
    /downtime/i,
    /after-hours[^.]+subject to availability/i,
    /IT equipment/i,
    /workstation/i,
    /archive|document/i,
    /lift booking|lift bookings/i,
    /labelled unload/i,
    /office removalists quote checklist/i,
    /href="\/adelaide-moving-guides\/office-relocation-checklist-adelaide\/"/,
    /href="\/removalists-adelaide-prices\/"/,
    /href="\/contact-us\/#quote-form"/,
  ]) {
    assert.match(office, pattern);
  }
  assert.doesNotMatch(office, /AFRA accredited|AFRA member|public liability \$|goods-in-transit cover \$|enterprise clients/i);
});

test('priority pages use AEO answer formatting and FAQ schema only follows visible FAQ', () => {
  for (const output of [
    'removalists-adelaide-prices/index.html',
    'adelaide-moving-guides/removalists-cost-adelaide/index.html',
    'adelaide-to-sydney-removalists/index.html',
    'office-removals-adelaide/index.html',
  ]) {
    const html = readDist(output);
    assert.ok(hasQuestionHeadingWithImmediateAnswer(html), `${output} missing AEO answer pattern`);
  }

  for (const htmlFile of walkHtmlFiles(distDir)) {
    const relative = path.relative(distDir, htmlFile).replace(/\\/g, '/');
    const html = readFileSync(htmlFile, 'utf8');
    const hasFaqSchema = schemaTypes(html).has('FAQPage');
    if (hasFaqSchema) {
      assert.ok(hasVisibleFaqMarkup(html), `${relative} has FAQ schema without visible FAQ`);
    }
  }
});

test('schema parses and keeps review, taxID, insurance, and AFRA guardrails safe', () => {
  for (const htmlFile of walkHtmlFiles(distDir)) {
    const relative = path.relative(distDir, htmlFile).replace(/\\/g, '/');
    const html = readFileSync(htmlFile, 'utf8');
    const jsonLd = extractJsonLd(html);

    for (const block of jsonLd) {
      const serialized = JSON.stringify(block);
      if (relative !== 'removalists-adelaide/index.html') {
        assert.doesNotMatch(serialized, /AggregateRating|aggregateRating|reviewCount|ratingValue|ReviewRating/i, `unsupported review schema in ${relative}`);
      }
      assert.doesNotMatch(serialized, /public liability\s*\$|goods-in-transit\s*\$|AFRA accredited|AFRA member/i, `unsafe credential schema in ${relative}`);

      for (const node of flattenJsonLdNodes(block)) {
        if (node.taxID) {
          assert.equal(node.taxID, expectedAbn, `${relative} contains unexpected taxID`);
        }
        if (node.identifier) {
          assert.doesNotMatch(JSON.stringify(node.identifier), /97\s?954\s?095\s?(?!119)\d+/, `${relative} contains unexpected identifier`);
        }
      }
    }

    assert.doesNotMatch(html, /fully insured|full insurance|AFRA accredited|AFRA member|public liability \$|goods-in-transit cover \$/i, `unsafe visible trust claim in ${relative}`);
  }
});

test('vercel security headers include the safe defaults required by the audit', () => {
  const vercel = readVercelConfig(root);
  const securityHeaderEntries = vercel.headers.filter((entry) =>
    entry.headers?.some((item) => String(item.key).toLowerCase() === 'content-security-policy')
  );
  const rootHeaders = securityHeaderEntries.find((entry) => entry.source === '/:path*')?.headers || [];
  const headerMap = new Map(rootHeaders.map((item) => [String(item.key).toLowerCase(), item.value]));

  assert.equal(headerMap.get('x-content-type-options'), 'nosniff');
  assert.equal(headerMap.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(headerMap.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headerMap.get('permissions-policy'), 'geolocation=(), microphone=(), camera=()');
  assert.match(headerMap.get('content-security-policy') || '', /default-src 'self'/i);
  assert.match(headerMap.get('content-security-policy') || '', /form-action 'self' https:\/\/api\.web3forms\.com/i);

  assert.ok(securityHeaderEntries.length > 0, 'expected at least one CSP header');
  for (const entry of securityHeaderEntries) {
    const csp = entry.headers.find((item) => String(item.key).toLowerCase() === 'content-security-policy')?.value || '';
    const connectSrc = csp.match(/(?:^|;\s*)connect-src\s+([^;]+)/i)?.[1] || '';
    const imgSrc = csp.match(/(?:^|;\s*)img-src\s+([^;]+)/i)?.[1] || '';

    for (const origin of [
      'https://www.google-analytics.com',
      'https://analytics.google.com',
      'https://www.googletagmanager.com',
      'https://region1.google-analytics.com',
      'https://api.web3forms.com',
      'https://maps.googleapis.com',
    ]) {
      assert.ok(connectSrc.split(/\s+/).includes(origin), `${entry.source} connect-src must include ${origin}`);
    }

    for (const blockedAd of [
      'https://pagead2.googlesyndication.com',
      'https://www.googleadservices.com',
      'https://ad.doubleclick.net',
      'https://stats.g.doubleclick.net',
    ]) {
      assert.equal(connectSrc.split(/\s+/).includes(blockedAd), false, `${entry.source} connect-src must exclude ${blockedAd}`);
    }
    assert.equal(imgSrc.split(/\s+/).includes('https:'), false, `${entry.source} img-src must not allow blanket https:`);

    assert.doesNotMatch(csp, /(?:^|;\s*)default-src\s+[^;]*\*/i, `${entry.source} must not use default-src *`);
    assert.doesNotMatch(connectSrc, /(?:^|\s)\*(?:\s|$)/, `${entry.source} must not use connect-src *`);
    assert.doesNotMatch(csp, /'unsafe-eval'/i, `${entry.source} must not allow unsafe-eval`);
  }
});

test('existing SEO validator passes after v7 changes', () => {
  const output = execFileSync(process.execPath, [path.join(root, 'scripts', 'seo-validate.mjs')], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.match(output, /bad pages = 0/);
  assert.match(output, /seo validation passed for \d+ pages/);
});

function readDist(relativePath) {
  const normalized = relativePath.replace(/\\/g, '/');
  const candidates = [
    path.join(distDir, relativePath),
  ];
  if (normalized.endsWith('/index.html') && normalized !== 'index.html') {
    const prefix = normalized.slice(0, -11);
    candidates.unshift(path.join(distDir, `${prefix}/index/index.html`));
  } else if (normalized.endsWith('.html') && !normalized.endsWith('/index.html') && normalized !== 'index.html' && normalized !== '404.html') {
    const prefix = normalized.slice(0, -5);
    candidates.unshift(path.join(distDir, `${prefix}/index.html`));
  }
  for (const c of candidates) {
    try {
      return readFileSync(c, 'utf8');
    } catch {
      // ignore
    }
  }
  return readFileSync(path.join(distDir, relativePath), 'utf8');
}

function extractMain(html = '') {
  return html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html;
}

function hasQuestionHeadingWithImmediateAnswer(html = '') {
  return /<(?:h[23]|summary)\b[^>]*>[^<]*\?<\/(?:h[23]|summary)>\s*(?:<div\b[^>]*>\s*)*<p\b[^>]*>[^<]+\./i.test(html);
}

function hasVisibleFaqMarkup(html = '') {
  return /class="[^"]*\b(?:faq-item|faq-grid|faq-section)\b/i.test(html);
}

function extractJsonLd(html = '') {
  return [...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
}

function flattenJsonLdNodes(value) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap(flattenJsonLdNodes);
  const own = Object.keys(value).length === 1 && value['@id'] ? [] : [value];
  const graph = Array.isArray(value['@graph']) ? value['@graph'].flatMap(flattenJsonLdNodes) : [];
  return [...own, ...graph];
}

function nodeTypes(node) {
  const value = node?.['@type'];
  return Array.isArray(value) ? value : value ? [value] : [];
}

function schemaTypes(html) {
  return new Set(extractJsonLd(html).flatMap(flattenJsonLdNodes).flatMap(nodeTypes));
}

function walkHtmlFiles(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      walkHtmlFiles(full, results);
    } else if (entry.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
