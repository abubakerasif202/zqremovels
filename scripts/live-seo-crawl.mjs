import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { parse, TEXT_NODE } from 'ultrahtml';

const origin = 'https://zqremovalsadelaide.com.au';
const outDir = process.argv[2] || 'docs/seo/next-phase';
mkdirSync(outDir, { recursive: true });

async function fetchText(url) {
  const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'ZQ-SEO-Audit/1.0' } });
  const text = await res.text();
  return { status: res.status, finalUrl: res.url, headers: Object.fromEntries(res.headers.entries()), text };
}

const sitemapIndex = await fetchText(`${origin}/sitemap.xml`);
const childSitemaps = [...sitemapIndex.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
const urlsBySitemap = new Map();
const allUrls = new Set();

for (const sm of childSitemaps) {
  if (sm.endsWith('sitemap-images.xml')) continue;
  const r = await fetchText(sm);
  const locs = [...r.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  const smName = path.posix.basename(new URL(sm).pathname);
  for (const l of locs) {
    allUrls.add(l);
    if (!urlsBySitemap.has(l)) urlsBySitemap.set(l, []);
    urlsBySitemap.get(l).push(smName);
  }
}

// Check ai-sitemap.xml and sitemap-images.xml
const aiSm = await fetchText(`${origin}/ai-sitemap.xml`);
const aiLocs = [...aiSm.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
const imgSm = await fetchText(`${origin}/sitemap-images.xml`);
const imgLocs = [...imgSm.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);

console.log(JSON.stringify({
  childSitemaps: childSitemaps.map((s) => path.posix.basename(s)),
  uniqueContentSitemapUrls: allUrls.size,
  aiSitemapUrls: aiLocs.length,
  imageSitemapPageUrls: imgLocs.length,
  overlapContentAndAi: aiLocs.filter((u) => allUrls.has(u)).length,
}, null, 2));

const extractMeta = (html, name) => {
  const m = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']*)["']`, 'i'))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${name}["']`, 'i'));
  return m ? m[1] : '';
};

const stripHtml = (s) => {
  const collect = (node) => {
    if (node.type === TEXT_NODE) return node.value;
    if (['script', 'style', 'template'].includes(node.name?.toLowerCase())) return ' ';
    return (node.children ?? []).map(collect).join(' ');
  };
  return collect(parse(String(s ?? ''))).replace(/\s+/g, ' ').trim();
};

const list = [...allUrls].sort();
// Also add known utility/noindex URLs to inspect live headers
for (const extra of ['/get-clearance-quote/', '/get-clearance-quote/?service=full', '/clearance-restricted-items/', '/clearance-partnerships/', '/privacy-policy/', '/terms-and-conditions/', '/privacy/', '/terms/', '/thank-you/', '/contact-us/']) {
  list.push(`${origin}${extra}`);
}
const uniqueList = [...new Set(list)];

const results = [];
const schemaIssues = [];
const concurrency = 6;
let idx = 0;

async function worker() {
  while (idx < uniqueList.length) {
    const url = uniqueList[idx++];
    try {
      const r = await fetchText(url);
      const html = r.text;
      const robots = extractMeta(html, 'robots');
      const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i) || [])[1] || '';
      const title = ((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
      const desc = extractMeta(html, 'description');
      const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripHtml(m[1]));
      const main = (html.match(/<main[\s\S]*?<\/main>/i) || [html])[0];
      const words = stripHtml(main).split(/\s+/).filter(Boolean).length;
      const ldBlocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
      const types = new Set();
      for (const b of ldBlocks) {
        try {
          const parsed = JSON.parse(b[1]);
          const nodes = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
          for (const n of nodes) {
            if (!n) continue;
            const ts = Array.isArray(n['@type']) ? n['@type'] : (n['@type'] ? [n['@type']] : []);
            for (const t of ts) types.add(String(t));
            if (ts.includes('Article') || ts.includes('BlogPosting')) {
              const miss = ['headline', 'datePublished', 'dateModified', 'author', 'publisher', 'image'].filter((k) => !n[k]);
              if (miss.length) schemaIssues.push({ url, type: ts.join('/'), issue: `Missing: ${miss.join(', ')}` });
            }
            if (ts.includes('BreadcrumbList') && Array.isArray(n.itemListElement) && n.itemListElement.length) {
              const first = n.itemListElement[0]?.item;
              const firstUrl = typeof first === 'string' ? first : first?.['@id'];
              if (firstUrl && firstUrl !== `${origin}/` && url !== `${origin}/`) {
                schemaIssues.push({ url, type: 'BreadcrumbList', issue: `Starts at ${firstUrl} (not homepage)` });
              }
            }
            if (ts.includes('MovingCompany') && n.priceRange && String(n.priceRange).length > 40) {
              schemaIssues.push({ url, type: 'MovingCompany', issue: `Verbose priceRange (${String(n.priceRange).length} chars)` });
            }
            if (ts.includes('MovingCompany') && n.url === origin) {
              schemaIssues.push({ url, type: 'MovingCompany', issue: `url missing trailing slash` });
            }
            if (n.url && n.url === origin) {
              schemaIssues.push({ url, type: ts.join('/'), issue: `bare origin url without trailing slash` });
            }
          }
        } catch (e) {
          schemaIssues.push({ url, type: 'JSON-LD', issue: `Invalid JSON: ${e.message}` });
        }
      }
      results.push({
        url,
        status: r.status,
        finalUrl: r.finalUrl,
        robots,
        xRobots: r.headers['x-robots-tag'] || '',
        canonical,
        inSitemap: urlsBySitemap.has(url) ? urlsBySitemap.get(url).join(';') : '',
        titleLen: title.length,
        title,
        descLen: desc.length,
        h1Count: h1s.length,
        h1: h1s[0] || '',
        mainWords: words,
        schemaTypes: [...types].sort().join(';'),
      });
    } catch (e) {
      results.push({ url, status: 'ERR', error: e.message });
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));

writeFileSync(path.join(outDir, 'live-crawl-summary.json'), JSON.stringify({ results, schemaIssues }, null, 2));

const byIssue = {};
for (const s of schemaIssues) {
  const k = `${s.type}: ${s.issue}`;
  byIssue[k] = (byIssue[k] || 0) + 1;
}
console.log('\nLIVE CRAWL TOTAL:', results.length);
console.log('NON-200:', results.filter((r) => r.status !== 200));
console.log('SITEMAP URLs WITH NOINDEX:', results.filter((r) => r.inSitemap && /noindex/i.test(r.robots || r.xRobots || '')));
console.log('LIVE SCHEMA ISSUES SUMMARY:');
for (const [k, v] of Object.entries(byIssue).sort((a, b) => b[1] - a[1])) console.log(`  x${v}  ${k}`);
console.log('\nARTICLES WITH MISSING FIELDS:');
for (const s of schemaIssues.filter((x) => x.type.includes('Article'))) console.log(`  ${s.url.replace(origin, '')}  ->  ${s.issue}`);
console.log('\nBREADCRUMBS NOT STARTING AT HOME:');
for (const s of schemaIssues.filter((x) => x.type === 'BreadcrumbList')) console.log(`  ${s.url.replace(origin, '')}  ->  ${s.issue}`);
console.log('\nLIVE PRIORITY PAGES:');
for (const p of ['/','/removalists-adelaide/','/removalists-adelaide-prices/','/office-removals-adelaide/','/cheap-removalists-adelaide/','/same-day-removalists-adelaide/','/removalists-adelaide-hills/','/removalists-gawler/','/aged-care-clearance-adelaide/','/clearance-guides/rental-end-of-lease-clearance-adelaide/','/clearance-guides/what-happens-to-unwanted-furniture-adelaide/','/clearance-guides/downsizing-checklist-adelaide-families/']) {
  const r = results.find((x) => x.url === origin + p);
  if (r) console.log(`  ${p}\n    status=${r.status} words=${r.mainWords} title(${r.titleLen})="${r.title}" desc(${r.descLen}) h1(${r.h1Count})="${r.h1}"`);
}
