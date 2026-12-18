// Internal link graph crawler. Works against a built directory (offline, used by tests) or a live
// origin (used for the production audit). Each link is classified as navigation (header, nav, footer,
// aside, breadcrumbs) or contextual (inside <main>, outside those regions).
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

// Single pass, so an escaped entity such as "&amp;lt;" is decoded once and never twice.
const ENTITIES = { '&amp;': '&', '&#39;': "'", '&apos;': "'", '&quot;': '"', '&nbsp;': ' ', '&lt;': '<', '&gt;': '>' };
const decode = (text) => text.replace(/&(?:amp|#39|apos|quot|nbsp|lt|gt);/g, (entity) => ENTITIES[entity]);
const attr = (attrs, name) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(attrs);
  return m ? decode(m[2] ?? m[3]) : undefined;
};

export function extractLinks(html) {
  const bodyStart = html.search(/<body\b/i);
  const body = bodyStart >= 0 ? html.slice(bodyStart) : html;
  const links = [];
  const tag = /<(\/?)(main|header|nav|footer|aside|a)\b([^>]*)>/gi;
  let inMain = 0;
  let inChrome = 0;
  let open = null;
  for (let m = tag.exec(body); m; m = tag.exec(body)) {
    const [, close, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (name === 'a') {
      if (close) {
        if (open) {
          const inner = body.slice(open.start, m.index);
          const alt = /<img\b[^>]*\balt\s*=\s*"([^"]*)"/i.exec(inner)?.[1];
          open.text = decode(inner.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim().toLowerCase()
            || (open.ariaLabel || alt || '[no text]').toLowerCase();
          delete open.start;
          links.push(open);
          open = null;
        }
      } else {
        const href = attr(attrs, 'href');
        open = href === undefined ? null : {
          href, start: tag.lastIndex, ariaLabel: attr(attrs, 'aria-label'),
          region: inChrome > 0 ? 'nav' : inMain > 0 ? 'contextual' : 'other',
        };
      }
    } else if (name === 'main') inMain = Math.max(0, inMain + (close ? -1 : 1));
    else inChrome = Math.max(0, inChrome + (close ? -1 : 1));
  }
  return links;
}

export function pageMeta(html) {
  const robots = (/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i.exec(html) || [])[1] || '';
  return {
    canonical: (/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i.exec(html) || [])[1] || '',
    indexable: !/noindex/i.test(robots),
    refresh: (/<meta[^>]+http-equiv="refresh"[^>]+content="[^"]*url=([^"]+)"/i.exec(html) || [])[1] || '',
  };
}

// Directory fetcher mirrors vercel.json: exact-source redirects, trailing-slash normalisation, static files.
export function directoryFetcher(dir, { origin, redirects = [] }) {
  const map = new Map();
  for (const rule of redirects) {
    if (typeof rule.source === 'string' && !/[:*()]/.test(rule.source) && !rule.has) {
      let destination = rule.destination;
      if (destination.startsWith(origin)) destination = destination.slice(origin.length) || '/';
      map.set(rule.source, destination);
    }
  }
  return async (route) => {
    if (map.has(route)) return { status: 301, location: map.get(route) };
    const file = route.endsWith('/') ? path.join(dir, route, 'index.html') : path.join(dir, route);
    if (existsSync(file) && statSync(file).isFile()) {
      return { status: 200, html: file.endsWith('.html') ? readFileSync(file, 'utf8') : '' };
    }
    if (!route.endsWith('/') && !path.extname(route) && existsSync(path.join(dir, route, 'index.html'))) {
      return { status: 308, location: `${route}/` };
    }
    return { status: 404 };
  };
}

export function liveFetcher(origin, { delayMs = 0 } = {}) {
  return async (route) => {
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    const res = await fetch(origin + route, { redirect: 'manual', headers: { 'user-agent': 'zq-link-audit/1.0' } });
    if (res.status >= 300 && res.status < 400) {
      const location = new URL(res.headers.get('location') || '/', origin + route);
      return { status: res.status, location: location.origin === origin ? location.pathname + location.search : location.href };
    }
    const type = res.headers.get('content-type') || '';
    return { status: res.status, html: res.status === 200 && type.includes('text/html') ? await res.text() : '' };
  };
}

async function follow(fetchRoute, route, origin) {
  const hops = [];
  let current = route;
  for (let i = 0; i < 6; i += 1) {
    const result = await fetchRoute(current);
    if (result.status >= 300 && result.status < 400 && result.location) {
      hops.push({ from: current, status: result.status, to: result.location });
      if (/^https?:\/\//.test(result.location)) return { final: result.location, status: 200, external: true, hops };
      current = result.location.split('#')[0].split('?')[0];
      continue;
    }
    return { final: current, ...result, hops };
  }
  return { final: current, status: 599, hops };
}

export async function crawl({ origin, fetchRoute, seeds = [], start = '/', concurrency = 6 }) {
  const pages = new Map();
  const edges = [];
  const seen = new Set([start]);
  let frontier = [{ route: start, depth: 0 }];
  const seedSet = new Set(seeds);
  const resolveCache = new Map();
  const resolve = async (route) => {
    if (!resolveCache.has(route)) resolveCache.set(route, follow(fetchRoute, route, origin));
    return resolveCache.get(route);
  };
  const visit = async ({ route, depth }) => {
    const res = await resolve(route);
    const page = { route: res.final, status: res.status, depth, html: res.html || '', ...pageMeta(res.html || '') };
    pages.set(res.final, page);
    if (res.status !== 200 || !res.html) return [];
    const next = [];
    for (const link of extractLinks(res.html)) {
      if (/^(mailto:|tel:|javascript:|data:|sms:)/i.test(link.href) || link.href.startsWith('#') || !link.href.trim()) continue;
      let url;
      try { url = new URL(link.href, origin + res.final); } catch { continue; }
      if (url.origin !== origin) continue;
      const target = await resolve(url.pathname);
      edges.push({
        from: res.final, href: link.href, path: url.pathname, hasQuery: Boolean(url.search), text: link.text, region: link.region,
        first: target.hops[0] ? target.hops[0].status : target.status, hops: target.hops, to: target.final, status: target.status,
      });
      if (target.status === 200 && target.html && /\.html?$|\/$/.test(target.final) && !seen.has(target.final)) {
        seen.add(target.final);
        next.push({ route: target.final, depth: depth === null ? null : depth + 1 });
      }
    }
    return next;
  };
  const drain = async (items) => {
    let next = [];
    for (let i = 0; i < items.length; i += concurrency) {
      const batches = await Promise.all(items.slice(i, i + concurrency).map(visit));
      next = next.concat(...batches);
    }
    return next;
  };
  while (frontier.length) frontier = await drain(frontier);
  // Seeds the crawl never reached are unreachable from the homepage. Visit them as extra roots (depth
  // null) so their outgoing links still count, and so they can be reported as orphans.
  for (const route of [...seedSet].sort()) {
    const res = await resolve(route);
    if (pages.has(res.final) || seen.has(res.final)) continue;
    seen.add(res.final);
    let extra = [{ route: res.final, depth: null }];
    while (extra.length) extra = await drain(extra);
  }
  return { pages, edges, origin };
}

export function analyse({ pages, edges, origin }) {
  const rows = new Map();
  for (const page of pages.values()) {
    if (page.status !== 200 || !page.html) continue;
    rows.set(page.route, {
      url: page.route, indexable: page.indexable, canonical: page.canonical,
      canonicalOk: !page.canonical || page.canonical === origin + page.route,
      depth: page.depth, incoming: 0, incomingContextual: 0, referrers: new Set(), contextualReferrers: new Set(),
      outgoing: 0, outgoingContextual: 0, anchors: new Map(),
    });
  }
  for (const edge of edges) {
    const from = rows.get(edge.from);
    if (from && edge.to !== edge.from) {
      from.outgoing += 1;
      if (edge.region === 'contextual') from.outgoingContextual += 1;
    }
    const to = rows.get(edge.to);
    if (!to || edge.to === edge.from) continue;
    to.incoming += 1;
    to.referrers.add(edge.from);
    if (edge.region === 'contextual') {
      to.incomingContextual += 1;
      to.contextualReferrers.add(edge.from);
      to.anchors.set(edge.text, (to.anchors.get(edge.text) || 0) + 1);
    }
  }
  const summary = [...rows.values()].map((row) => {
    const [topAnchor = '', topCount = 0] = [...row.anchors.entries()].sort((a, b) => b[1] - a[1])[0] || [];
    return {
      ...row, uniqueReferrers: row.referrers.size, uniqueContextualReferrers: row.contextualReferrers.size,
      topAnchor, topAnchorShare: row.incomingContextual ? topCount / row.incomingContextual : 0,
      orphan: row.indexable && row.incoming === 0, contextualOrphan: row.indexable && row.incomingContextual === 0,
    };
  }).sort((a, b) => a.url.localeCompare(b.url));
  const broken = edges.filter((edge) => edge.status >= 400);
  const redirected = edges.filter((edge) => edge.hops.length > 0 && edge.status < 400);
  const canonicalMismatch = summary.filter((row) => !row.canonicalOk && row.indexable);
  return { summary, broken, redirected, canonicalMismatch };
}

export const csvColumns = ['url', 'indexable', 'canonical_ok', 'depth', 'incoming', 'incoming_contextual', 'unique_referrers', 'unique_contextual_referrers', 'outgoing', 'outgoing_contextual', 'top_contextual_anchor', 'top_anchor_share', 'orphan', 'contextual_orphan'];
const csvCell = (value) => `"${String(value).replaceAll('"', '""')}"`;
export function toCsv(summary) {
  const lines = [csvColumns.join(',')];
  for (const r of summary) {
    lines.push([r.url, r.indexable, r.canonicalOk, r.depth ?? '', r.incoming, r.incomingContextual, r.uniqueReferrers, r.uniqueContextualReferrers,
      r.outgoing, r.outgoingContextual, r.topAnchor, r.topAnchorShare.toFixed(2), r.orphan, r.contextualOrphan].map(csvCell).join(','));
  }
  return `${lines.join('\n')}\n`;
}
