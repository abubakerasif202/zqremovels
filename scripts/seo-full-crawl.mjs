import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { parse, TEXT_NODE } from 'ultrahtml';

const distDir = process.argv[2] || 'site-dist';
const outDir = process.argv[3] || 'docs/seo/next-phase';
mkdirSync(outDir, { recursive: true });

const siteOrigin = 'https://zqremovalsadelaide.com.au';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function getSitemapUrls(file) {
  try {
    const xml = readFileSync(path.join(distDir, file), 'utf8');
    return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  } catch {
    return [];
  }
}

const sitemapMembership = new Map();
for (const sm of ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml', 'sitemap-images.xml', 'ai-sitemap.xml']) {
  for (const loc of getSitemapUrls(sm)) {
    if (!sitemapMembership.has(loc)) sitemapMembership.set(loc, []);
    sitemapMembership.get(loc).push(sm);
  }
}

const stripHtml = (s) => {
  const collect = (node) => {
    if (node.type === TEXT_NODE) return node.value;
    if (['script', 'style', 'template'].includes(node.name?.toLowerCase())) return ' ';
    return (node.children ?? []).map(collect).join(' ');
  };
  return collect(parse(String(s ?? ''))).replace(/\s+/g, ' ').trim();
};

const extractMeta = (html, name) => {
  const m = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']*)["']`, 'i'))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${name}["']`, 'i'));
  return m ? m[1] : '';
};

const extractMain = (html) => {
  const m = html.match(/<main[\s\S]*?<\/main>/i);
  return m ? m[0] : html;
};

const rows = [];
const schemaIssues = [];
const indexabilityRows = [];
const technicalIssues = [];

const htmlFiles = walk(distDir).filter((f) => f.endsWith('.html')).sort();

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replaceAll('\\', '/');
  const urlPath = rel === 'index.html'
    ? '/'
    : rel.endsWith('/index.html')
      ? `/${rel.slice(0, -10)}`
      : `/${rel}`;
  const fullUrl = `${siteOrigin}${urlPath}`;
  const html = readFileSync(file, 'utf8');

  const robots = extractMeta(html, 'robots');
  const isNoindex = /noindex/i.test(robots);
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i) || [])[1] || '';
  const title = ((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const description = extractMeta(html, 'description');
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripHtml(m[1]));
  const h1 = h1Matches[0] || '';
  const mainText = stripHtml(extractMain(html));
  const wordCount = mainText ? mainText.split(/\s+/).length : 0;
  const ogTitle = extractMeta(html, 'og:title');
  const ogImage = extractMeta(html, 'og:image');
  const twitterCard = extractMeta(html, 'twitter:card');
  const hasRefresh = /http-equiv=["']refresh["']/i.test(html);
  const sms = sitemapMembership.get(fullUrl) || [];
  const contentSms = sms.filter((s) => s !== 'sitemap-images.xml' && s !== 'ai-sitemap.xml');

  // Heading hierarchy check
  const headings = [...extractMain(html).matchAll(/<(h[1-6])\b[^>]*>/gi)].map((m) => Number(m[1][1]));
  let headingSkips = 0;
  for (let i = 1; i < headings.length; i += 1) {
    if (headings[i] > headings[i - 1] + 1) headingSkips += 1;
  }

  // Image alt check
  const imgs = [...extractMain(html).matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingAlt = imgs.filter((tag) => !/\balt=["'][^"']*["']/i.test(tag)).length;

  // JSON-LD check
  const ldBlocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const schemaTypes = new Set();
  for (const b of ldBlocks) {
    try {
      const parsed = JSON.parse(b[1]);
      const nodes = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
      for (const n of nodes) {
        if (!n) continue;
        const ts = Array.isArray(n['@type']) ? n['@type'] : (n['@type'] ? [n['@type']] : []);
        for (const t of ts) schemaTypes.add(String(t));
        if (ts.includes('Article') || ts.includes('BlogPosting')) {
          const missing = ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image'].filter((k) => !n[k]);
          if (missing.length) {
            schemaIssues.push({
              url: fullUrl,
              type: ts.join('/'),
              severity: missing.some((k) => ['headline', 'datePublished', 'author', 'image'].includes(k)) ? 'warning' : 'notice',
              issue: `Missing recommended Article fields: ${missing.join(', ')}`,
            });
          }
        }
        if (ts.includes('BreadcrumbList') && Array.isArray(n.itemListElement) && n.itemListElement.length) {
          const firstItem = n.itemListElement[0]?.item;
          const firstUrl = typeof firstItem === 'string' ? firstItem : firstItem?.['@id'];
          if (firstUrl && firstUrl !== `${siteOrigin}/` && fullUrl !== `${siteOrigin}/`) {
            schemaIssues.push({
              url: fullUrl,
              type: 'BreadcrumbList',
              severity: 'warning',
              issue: `Breadcrumb position 1 is ${firstUrl} instead of homepage ${siteOrigin}/`,
            });
          }
        }
        if (ts.includes('MovingCompany') && n.priceRange && String(n.priceRange).length > 40) {
          schemaIssues.push({
            url: fullUrl,
            type: 'MovingCompany',
            severity: 'notice',
            issue: `priceRange is verbose (${String(n.priceRange).length} chars)`,
          });
        }
      }
    } catch (e) {
      schemaIssues.push({ url: fullUrl, type: 'JSON-LD', severity: 'error', issue: `Invalid JSON: ${e.message}` });
    }
  }

  let pageType = 'other';
  if (hasRefresh) pageType = 'redirect-html';
  else if (rel === 'index.html') pageType = 'home';
  else if (rel === '404.html') pageType = '404';
  else if (urlPath.startsWith('/clearance-guides/')) pageType = 'clearance-guide';
  else if (urlPath.startsWith('/adelaide-moving-guides/')) pageType = 'moving-guide';
  else if (urlPath.includes('clearance') || urlPath.startsWith('/furniture-disposal-') || urlPath.startsWith('/white-goods-') || urlPath.startsWith('/rubbish-removal-') || urlPath.startsWith('/downsizing-services-')) pageType = 'clearance';
  else if (urlPath.startsWith('/removalists-') && !urlPath.includes('prices') && urlPath !== '/removalists-adelaide/') pageType = 'suburb';
  else if (urlPath.includes('removals') || urlPath.includes('removalists') || urlPath.startsWith('/services/') || urlPath.includes('movers')) pageType = 'service';
  else pageType = 'core-page';

  const indexable = !isNoindex && !hasRefresh && rel !== '404.html';
  const classification = hasRefresh
    ? 'Redirect stub HTML (covered by vercel.json)'
    : rel === '404.html'
      ? '404 error page'
      : isNoindex
        ? (urlPath.includes('privacy') || urlPath.includes('terms') || urlPath.includes('disclaimer') || urlPath.includes('cookie') ? 'Legal page (intentional noindex)'
          : urlPath.includes('thank-you') || urlPath.includes('quote') ? 'Utility / confirmation page (intentional noindex)'
            : urlPath.includes('concept') || urlPath.includes('facebook-offer') || urlPath.includes('restricted') || urlPath.includes('partnerships') ? 'Campaign/utility page (intentional noindex)'
              : 'Noindex review required')
        : 'Indexable canonical page';

  rows.push({
    url: fullUrl,
    pageType,
    indexable: indexable ? 'yes' : 'no',
    robots,
    canonical,
    contentSitemaps: contentSms.join(';'),
    allSitemaps: sms.join(';'),
    title,
    titleLen: title.length,
    descLen: description.length,
    description,
    h1Count: h1Matches.length,
    h1,
    headingSkips,
    imgsMissingAlt,
    mainWordCount: wordCount,
    schemaTypes: [...schemaTypes].sort().join(';'),
    hasOg: ogTitle && ogImage ? 'yes' : 'no',
    hasTwitter: twitterCard ? 'yes' : 'no',
  });

  indexabilityRows.push({
    url: fullUrl,
    pageType,
    robots,
    canonical,
    canonicalSelf: canonical === fullUrl ? 'yes' : 'no',
    inContentSitemap: contentSms.length ? 'yes' : 'no',
    inImageSitemap: sms.includes('sitemap-images.xml') ? 'yes' : 'no',
    inAiSitemap: sms.includes('ai-sitemap.xml') ? 'yes' : 'no',
    classification,
  });

  if (indexable) {
    if (canonical !== fullUrl) technicalIssues.push({ url: fullUrl, severity: 'error', area: 'canonical', issue: `Canonical ${canonical} != ${fullUrl}` });
    if (h1Matches.length !== 1) technicalIssues.push({ url: fullUrl, severity: 'error', area: 'h1', issue: `H1 count = ${h1Matches.length}` });
    if (!contentSms.length) technicalIssues.push({ url: fullUrl, severity: 'error', area: 'sitemap', issue: 'Indexable page missing from content sitemaps' });
    if (headingSkips > 0) technicalIssues.push({ url: fullUrl, severity: 'notice', area: 'headings', issue: `${headingSkips} heading level skip(s) in <main>` });
    if (imgsMissingAlt > 0) technicalIssues.push({ url: fullUrl, severity: 'warning', area: 'images', issue: `${imgsMissingAlt} image(s) missing alt attribute` });
    if (description.length < 120) technicalIssues.push({ url: fullUrl, severity: 'notice', area: 'meta-description', issue: `Short description (${description.length} chars)` });
    if (description.length > 165) technicalIssues.push({ url: fullUrl, severity: 'notice', area: 'meta-description', issue: `Long description (${description.length} chars)` });
    if (title.length > 65) technicalIssues.push({ url: fullUrl, severity: 'notice', area: 'title', issue: `Long title (${title.length} chars)` });
    if (wordCount < 350) technicalIssues.push({ url: fullUrl, severity: 'warning', area: 'content', issue: `Low main word count (${wordCount})` });
  }
}

const csvEsc = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const writeCsv = (name, data) => {
  if (!data.length) return;
  const cols = Object.keys(data[0]);
  const lines = [cols.join(','), ...data.map((r) => cols.map((c) => csvEsc(r[c])).join(','))];
  writeFileSync(path.join(outDir, name), `${lines.join('\n')}\n`, 'utf8');
};

writeCsv('url-inventory.csv', rows);
writeCsv('schema-validation.csv', schemaIssues);
writeCsv('indexability-matrix.csv', indexabilityRows);
writeCsv('technical-issues.csv', technicalIssues);

console.log(JSON.stringify({
  totalHtmlFiles: rows.length,
  indexablePages: rows.filter((r) => r.indexable === 'yes').length,
  noindexOrRedirect: rows.filter((r) => r.indexable === 'no').length,
  pageTypes: rows.reduce((a, r) => ((a[r.pageType] = (a[r.pageType] || 0) + 1), a), {}),
  noindexClassifications: indexabilityRows.filter((r) => r.classification !== 'Indexable canonical page').reduce((a, r) => ((a[r.classification] = (a[r.classification] || 0) + 1), a), {}),
  schemaIssuesByType: schemaIssues.reduce((a, r) => {
    const k = `${r.severity}:${r.type}:${r.issue.slice(0, 60)}`;
    a[k] = (a[k] || 0) + 1;
    return a;
  }, {}),
  technicalIssuesByArea: technicalIssues.reduce((a, r) => {
    const k = `${r.severity}:${r.area}`;
    a[k] = (a[k] || 0) + 1;
    return a;
  }, {}),
}, null, 2));
