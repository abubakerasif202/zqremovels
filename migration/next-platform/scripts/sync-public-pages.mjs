import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEMENT_NODE, TEXT_NODE, parse } from 'ultrahtml';
import { clearanceReleasePages } from '../../../site-src/data/clearance-pages.mjs';

import { stagePublicAsset } from './stage-public-asset.mjs';

const candidateRoot = fileURLToPath(new URL('../', import.meta.url));
const apex = 'https://zqremovalsadelaide.com.au';
const dist = fileURLToPath(new URL('../../../site-dist/', import.meta.url));
const assetRoot = fileURLToPath(new URL('../public/_zq-content/', import.meta.url));
const generated = new URL('../.generated/', import.meta.url);
const fromDist = (name) => readFileSync(resolve(dist, name), 'utf8');
const feeds = ['pages', 'services', 'suburbs', 'guides'];
const utilityPaths = ['/privacy-policy/', '/terms-and-conditions/', '/book-consultation/', '/thank-you/'];
const clearance = clearanceReleasePages(true);
const registry = JSON.parse(readFileSync(new URL('../../../site-src/pages.json', import.meta.url), 'utf8'));
const existing = new Set([
  '/', '/removalists-adelaide-prices/', '/get-clearance-quote/',
  ...clearance.filter(({ robots }) => robots === 'index,follow')
    .map(({ canonical }) => new URL(canonical).pathname),
]);
const pathPattern = /^\/(?:[a-z0-9-]+\/)*$/;
const imagePattern = /^\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:webp|avif|jpg|jpeg|png|gif)$/i;
const tags = new Set(['header','footer','nav','section','article','aside','div','p','h1','h2','h3','h4','h5','h6','ol','ul','li','dl','dt','dd','details','summary','figure','figcaption','picture','source','img','table','caption','thead','tbody','tfoot','tr','th','td','blockquote','strong','em','b','i','mark','small','span','a','time','abbr','del','ins','q','cite','address','br','hr','code','pre','sub','sup']);
const passiveTags = new Set(['script','style','link','svg','iframe','object','embed','canvas','noscript','template','input','select','option','textarea','button','video','audio','dialog','progress','meter']);
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bull: '•', hellip: '…', copy: '©', reg: '®', times: '×', check: '✓' };
const decode = (value = '') => value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
  if (key[0] !== '#') return Object.hasOwn(entities, key) ? entities[key] : entity;
  const hex = key[1]?.toLowerCase() === 'x';
  const unicode = Number.parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
  return Number.isInteger(unicode) && unicode > 0 && unicode <= 0x10FFFF ? String.fromCodePoint(unicode) : entity;
});
const findAll = (node, predicate) => [
  ...(node.type === ELEMENT_NODE && predicate(node) ? [node] : []),
  ...(node.children ?? []).flatMap((child) => findAll(child, predicate)),
];
const find = (node, predicate) => findAll(node, predicate)[0];
const valueOf = (node) => node?.type === TEXT_NODE ? node.value : (node?.children ?? []).map(valueOf).join('');
const meta = (head, attr, key) => decode(find(head, (n) => n.name === 'meta' && n.attributes[attr] === key)?.attributes.content).trim();

if (!existsSync(dist)) throw new Error('Missing root site-dist: run node scripts/build-site.mjs at the worktree root without provider/Vercel configuration.');
const distReal = realpathSync(dist);
const originals = feeds.flatMap((feed) => [...fromDist('sitemap-' + feed + '.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(decode(match[1]))));
if (!originals.length || originals.some((url) => url.origin !== apex || !pathPattern.test(url.pathname) || url.search || url.hash)) throw new Error('Unexpected origin or path in provider-disabled local sitemap.');
const routes = new Set([...originals.map((url) => url.pathname), ...existing, ...utilityPaths]);
const copied = new Set();

function image(path, route) {
  let url;
  try { url = new URL(decode(path), apex + route); }
  catch { return undefined; }
  if (url.origin !== apex || !imagePattern.test(url.pathname) ||
    url.pathname.split('/').some((part) => part === '.' || part === '..')) return undefined;
  const file = resolve(dist, '.' + url.pathname);
  if (!existsSync(file)) return undefined;
  const origin = realpathSync(file);
  const local = relative(distReal, origin);
  if (local === '..' || local.startsWith('..' + sep) || resolve(distReal, local) !== origin) throw new Error('Asset resolved outside source output.');
  if (!copied.has(url.pathname)) {
    const out = resolve(assetRoot, '.' + url.pathname);
    stagePublicAsset(candidateRoot, out, origin);
    copied.add(url.pathname);
  }
  return '/_zq-content' + url.pathname;
}

function link(value, route) {
  const href = decode(value).trim();
  if (!href) return undefined;
  if (/^#[a-zA-Z][\w:.-]*$/.test(href)) return href;
  if (/^tel:\+?[\d -]{5,20}$/.test(href) || /^mailto:[\w.+-]+@zqremovalsadelaide\.com\.au$/i.test(href)) return href;
  let url;
  try { url = new URL(href, apex + route); }
  catch { return undefined; }
  if (url.origin !== apex) return undefined;
  const path = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
  return routes.has(path) ? path + url.search + url.hash : undefined;
}

function srcset(value, route) {
  return value?.split(',').map((entry) => {
    const [source, descriptor] = entry.trim().split(/\s+/);
    const projected = image(source, route);
    return projected && (!descriptor || /^(?:[1-9]\d*w|[1-9](?:\.\d+)?x)$/.test(descriptor))
      ? [projected, descriptor].filter(Boolean).join(' ') : undefined;
  }).filter(Boolean).join(', ');
}

function project(node, route) {
  if (node.type === TEXT_NODE) return [decode(node.value)];
  if (node.type !== ELEMENT_NODE || passiveTags.has(node.name)) return [];
  const attrs = node.attributes;
  if (Object.hasOwn(attrs, 'hidden') || attrs['aria-hidden'] === 'true') return [];
  if (node.name === 'form') return [{
    tag: 'p', children: ['Form submissions are disabled in this local review. No information is sent.'],
    ...(attrs.id && /^[a-z][\w:.-]*$/i.test(attrs.id) ? { id: attrs.id } : {}),
  }];
  const children = (node.children ?? []).flatMap((child) => project(child, route));
  if (!tags.has(node.name)) return children;
  const tag = node.name;
  const id = /^[a-z][\w:.-]*$/i.test(attrs.id || '') ? attrs.id : undefined;
  const href = tag === 'a' ? link(attrs.href, route) : undefined;
  const src = tag === 'img' ? image(attrs.src, route) : undefined;
  const srcSet = tag === 'source' || tag === 'img' ? srcset(attrs.srcset, route) : undefined;
  if ((tag === 'img' && !src) || (tag === 'source' && !srcSet)) return [];
  const fileProps = tag === 'img' ? {
    src, alt: decode(attrs.alt), loading: 'lazy',
    ...(/^\d{1,5}$/.test(attrs.width || '') ? { width: Number(attrs.width) } : {}),
    ...(/^\d{1,5}$/.test(attrs.height || '') ? { height: Number(attrs.height) } : {}),
  } : {};
  return [{
    tag: tag === 'a' && !href ? 'span' : tag,
    ...(id ? { id } : {}),
    ...(href ? { href } : {}),
    ...(srcSet ? { srcSet } : {}),
    ...(srcSet && attrs.sizes ? { sizes: decode(attrs.sizes) } : {}),
    ...(tag === 'source' && attrs.media ? { media: decode(attrs.media) } : {}),
    ...(tag === 'source' && /^image\/(?:webp|avif|jpeg|png)$/.test(attrs.type || '') ? { type: attrs.type } : {}),
    ...(tag === 'th' && /^(row|col|rowgroup|colgroup)$/.test(attrs.scope || '') ? { scope: attrs.scope } : {}),
    ...((tag === 'td' || tag === 'th') && /^[1-9]\d?$/.test(attrs.colspan || '') ? { colSpan: Number(attrs.colspan) } : {}),
    ...((tag === 'td' || tag === 'th') && /^[1-9]\d?$/.test(attrs.rowspan || '') ? { rowSpan: Number(attrs.rowspan) } : {}),
    ...fileProps,
    children,
  }];
}

function jsonLd(head) {
  return findAll(head, (n) => n.name === 'script' && n.attributes.type === 'application/ld+json')
    .map((node) => JSON.stringify(JSON.parse(valueOf(node))).replace(/</g, '\\u003c'));
}

const seo = [];
const pages = [...routes].sort().flatMap((route) => {
  const clearancePage = clearance.find(({ canonical }) => canonical === apex + route);
  if (existing.has(route) && clearancePage) {
    const h1 = clearancePage.contentHtml ? find(parse(clearancePage.contentHtml), (node) => node.name === 'h1') : undefined;
    seo.push({
      route, canonical: clearancePage.canonical, title: clearancePage.title, description: clearancePage.description,
      h1: decode(valueOf(h1)).trim(),
      intendedRobots: clearancePage.robots,
      jsonLd: clearancePage.jsonLd.map((entry) => JSON.stringify(JSON.parse(entry)).replace(/</g, '\\u003c')),
      openGraph: {}, twitter: {},
    });
    return [];
  }
  const root = parse(fromDist(route.slice(1) + 'index.html'));
  const head = find(root, (n) => n.name === 'head');
  const main = find(root, (n) => n.name === 'main');
  if (!head || !main) throw new Error('Missing canonical head/main: ' + route);
  const canonical = find(head, (n) => n.name === 'link' && n.attributes.rel === 'canonical')?.attributes.href;
  if (canonical !== apex + route) throw new Error('Canonical drift: ' + route);
  const clearanceMetadata = route === '/' ? registry.find((entry) => entry.output === 'index.html')?.clearanceMetadata : undefined;
  const title = clearanceMetadata?.title || decode(valueOf(find(head, (n) => n.name === 'title'))).trim();
  const description = clearanceMetadata?.description || meta(head, 'name', 'description');
  const h1 = findAll(main, (n) => n.name === 'h1');
  if (!title || !description || h1.length !== 1) throw new Error('Missing title, description or singular H1: ' + route);
  const openGraph = (name) => clearanceMetadata?.[name] || meta(head, 'property', 'og:' + name);
  const twitter = (name) => clearanceMetadata?.[name] || meta(head, 'name', 'twitter:' + name);
  const bodyClasses = find(root, (node) => node.name === 'body')?.attributes.class?.split(/\s+/) ?? [];
  const analyticsContext = bodyClasses.includes('page-suburb') ? 'suburb'
    : bodyClasses.some((name) => ['page-service-local', 'page-service-furniture', 'page-service-operations',
      'page-service-packing', 'page-guide-article'].includes(name)) ? 'service' : undefined;
  const metadata = {
    analyticsContext,
    route, canonical, title, description, h1: decode(valueOf(h1[0])).trim(),
    intendedRobots: meta(head, 'name', 'robots'),
    jsonLd: jsonLd(head),
    imageCount: findAll(main, (n) => n.name === 'img').length,
    openGraph: { title: openGraph('title'), description: openGraph('description'), image: openGraph('image'), imageAlt: openGraph('image:alt'), siteName: openGraph('site_name'), locale: openGraph('locale') },
    twitter: { title: twitter('title'), description: twitter('description'), image: twitter('image'), imageAlt: twitter('image:alt') },
  };
  seo.push(metadata);
  if (existing.has(route)) return [];
  return [{
    ...metadata,
    nodes: route === '/thank-you/' ? [
      { tag:'h1', children:['Moving quote preview'] },
      { tag:'p', children:['Local preview only: no enquiry has been received or sent.'] },
      { tag:'a', href:'/contact-us/', children:['Back to contact'] },
    ] : main.children.flatMap((node) => project(node, route)),
  }];
});
mkdirSync(generated, { recursive: true });
writeFileSync(new URL('./public-pages.json', generated), JSON.stringify(pages) + '\n');
writeFileSync(new URL('./public-seo.json', generated), JSON.stringify(seo) + '\n');
console.log('Projected ' + pages.length + ' public routes with ' + copied.size + ' local image assets.');
