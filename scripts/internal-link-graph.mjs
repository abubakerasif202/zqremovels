// Usage:
//   node scripts/internal-link-graph.mjs [--dir site-dist | --live https://zqremovalsadelaide.com.au]
//        [--csv docs/seo/phase-14/internal-link-graph.csv] [--md docs/seo/phase-14/internal-link-audit.md] [--json]
// Crawls from the homepage and reports incoming/outgoing links, depth, referrers, anchors, orphans,
// broken and redirected internal links, and canonical mismatches. Exit code 1 when links are broken.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { analyse, crawl, directoryFetcher, liveFetcher, toCsv } from '../tests/helpers/link-graph.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const live = opt('--live');
const dir = opt('--dir', 'site-dist');
const origin = (live || 'https://zqremovalsadelaide.com.au').replace(/\/$/, '');
const csvPath = opt('--csv');
const mdPath = opt('--md');

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

let fetchRoute;
let seeds;
if (live) {
  fetchRoute = liveFetcher(origin);
  const index = await (await fetch(`${origin}/sitemap.xml`)).text();
  seeds = [];
  for (const map of [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
    const xml = await (await fetch(map)).text();
    if (xml.includes('<sitemapindex')) continue;
    seeds.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
  }
} else {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
  fetchRoute = directoryFetcher(dir, { origin, redirects: vercel.redirects });
  seeds = walk(dir).filter((f) => f.endsWith('index.html')).map((f) => `/${path.relative(dir, path.dirname(f)).replaceAll('\\', '/')}/`.replace('//', '/'));
}

const graph = await crawl({ origin, fetchRoute, seeds });
const result = analyse(graph);
const { summary, broken, redirected, canonicalMismatch } = result;
const indexable = summary.filter((r) => r.indexable);
const nav = graph.edges.filter((e) => e.region !== 'contextual').length;
const contextual = graph.edges.length - nav;

if (csvPath) { mkdirSync(path.dirname(csvPath), { recursive: true }); writeFileSync(csvPath, toCsv(summary)); }

const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '0%');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const byDepth = {};
for (const r of indexable) byDepth[r.depth ?? 'unreachable'] = (byDepth[r.depth ?? 'unreachable'] || 0) + 1;
const groupedRedirects = new Map();
for (const e of redirected) {
  const key = `${e.path} -> ${e.to}`;
  const entry = groupedRedirects.get(key) || { count: 0, pages: new Set(), hops: e.hops.map((h) => h.status).join('>') };
  entry.count += 1; entry.pages.add(e.from); groupedRedirects.set(key, entry);
}
const lowContext = indexable.filter((r) => r.uniqueContextualReferrers <= 2).sort((a, b) => a.uniqueContextualReferrers - b.uniqueContextualReferrers);
const concentrated = indexable.filter((r) => r.incomingContextual >= 5 && r.topAnchorShare >= 0.6);

const lines = [
  `# Internal link audit`, '',
  `Source: ${live ? `live crawl of ${origin}` : `directory ${dir}`}. Seeds: ${seeds.length} sitemap or built pages. Crawl starts at \`/\`.`, '',
  '## Summary', '',
  table(['Metric', 'Value'], [
    ['Pages crawled (HTTP 200 HTML)', summary.length], ['Indexable pages', indexable.length],
    ['Internal link instances', graph.edges.length], ['Navigation/chrome links (header, nav, footer, aside, breadcrumbs)', `${nav} (${pct(nav, graph.edges.length)})`],
    ['Contextual links (inside main)', `${contextual} (${pct(contextual, graph.edges.length)})`],
    ['Broken internal link instances', broken.length], ['Internal links through a redirect', redirected.length],
    ['Indexable pages with no incoming link (orphans)', indexable.filter((r) => r.orphan).length],
    ['Indexable pages with no contextual incoming link', indexable.filter((r) => r.contextualOrphan).length],
    ['Indexable pages whose canonical differs from their URL', canonicalMismatch.length],
  ]), '',
  '## Crawl depth (indexable pages)', '', table(['Depth', 'Pages'], Object.entries(byDepth).map(([d, n]) => [d, n])), '',
  '## Broken destinations', '',
  broken.length ? table(['From', 'Href', 'Status'], broken.slice(0, 40).map((e) => [e.from, e.href, e.status])) : 'None.', '',
  '## Internal links that redirect', '',
  groupedRedirects.size ? table(['Link target -> destination', 'Hops', 'Link instances', 'Pages'], [...groupedRedirects.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 25).map(([k, v]) => [k, v.hops, v.count, v.pages.size])) : 'None.', '',
  '## Canonical mismatches', '',
  canonicalMismatch.length ? table(['Page', 'Canonical'], canonicalMismatch.slice(0, 40).map((r) => [r.url, r.canonical])) : 'None.', '',
  '## Orphans and thinly linked pages (indexable, 2 or fewer unique contextual referrers)', '',
  table(['Page', 'Depth', 'Incoming (all)', 'Contextual referrers'], lowContext.slice(0, 40).map((r) => [r.url, r.depth ?? 'unreachable', r.incoming, r.uniqueContextualReferrers])), '',
  '## Anchor concentration (5+ contextual links where one anchor is 60%+)', '',
  concentrated.length ? table(['Page', 'Contextual links', 'Top anchor', 'Share'], concentrated.map((r) => [r.url, r.incomingContextual, `"${r.topAnchor}"`, pct(r.topAnchorShare, 1)])) : 'None.', '',
];
if (mdPath) { mkdirSync(path.dirname(mdPath), { recursive: true }); writeFileSync(mdPath, `${lines.join('\n')}\n`); }

if (args.includes('--json')) {
  console.log(JSON.stringify({ pages: summary.length, edges: graph.edges.length, broken: broken.length, redirected: redirected.length,
    orphans: indexable.filter((r) => r.orphan).map((r) => r.url), summary: summary.map(({ referrers, contextualReferrers, anchors, ...rest }) => rest) }, null, 1));
} else {
  console.log(lines.slice(0, 20).join('\n'));
}
process.exit(broken.length ? 1 : 0);
