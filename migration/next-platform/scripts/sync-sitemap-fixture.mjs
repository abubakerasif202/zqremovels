import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stagePublicAsset } from './stage-public-asset.mjs';
import { clearanceReleasePages } from '../../../site-src/data/clearance-pages.mjs';

const origin = 'https://zqremovalsadelaide.com.au';
const source = fileURLToPath(new URL('../../../site-dist/', import.meta.url));
const published = fileURLToPath(new URL('../public/', import.meta.url));
const generated = new URL('../.generated/', import.meta.url);
const childFeeds = ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml', 'sitemap-images.xml'];
const imageFeed = childFeeds.at(-1);
const pricing = origin + '/house-clearance-prices-adelaide/';
const homepageImage = '/media/house-clearance-home-960w.webp';
const history = JSON.parse(readFileSync(new URL('../../../site-src/data/sitemap-content-history.json', import.meta.url), 'utf8')).pages;
const registry = JSON.parse(readFileSync(new URL('../../../site-src/pages.json', import.meta.url), 'utf8'));
const sourceHomepage = readFileSync(new URL('../../../site-src/content/index.html', import.meta.url), 'utf8');
const sourceImageTag = sourceHomepage.match(/<img\s+src="\/media\/house-clearance-home-960w\.webp"[^>]*>/)?.[0];
const imageCaption = sourceImageTag?.match(/\balt="([^"]+)"/)?.[1];
const homepageTitle = registry.find((page) => page.output === 'index.html')?.clearanceMetadata?.title;
if (!imageCaption || !homepageTitle) throw new Error('Missing tracked clearance homepage image caption or metadata.');

function escapeXml(input) {
  return input.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
}

function extractEntries(name) {
  const xml = readFileSync(resolve(source, name), 'utf8');
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
  if (!entries.length) throw new Error('Empty local sitemap fixture: ' + name);
  return entries;
}

const imageAssets = new Set();
const crawlPaths = new Set();
const xmlByFeed = {};
const datesByFeed = new Map();
const pathPattern = /^\/(?:[a-z0-9-]+\/)*$/;
const assetPattern = /^\/media\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.webp$/;

function readLocalCanonical(entry) {
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  if (!loc?.startsWith(origin + '/') || !pathPattern.test(loc.slice(origin.length))) {
    throw new Error('Invalid local sitemap canonical: ' + loc);
  }
  return loc;
}

function addClearancePage(entryList, canonical) {
  if (!canonical.startsWith(origin + '/') || !pathPattern.test(canonical.slice(origin.length))) {
    throw new Error('Invalid clearance sitemap canonical: ' + canonical);
  }
  // These production entries have no hash-verified date in the current local rendering.
  entryList.push('\n    <loc>' + escapeXml(canonical) + '</loc>\n  ');
}

const clearance = clearanceReleasePages(true).filter(({ robots }) => robots.split(/[, ]+/).includes('index'));

for (const [index, name] of childFeeds.entries()) {
  const entries = extractEntries(name);
  if (index === 0) {
    if (!clearance.some(({ canonical }) => canonical === pricing)) throw new Error('Missing indexable clearance pricing contract.');
    addClearancePage(entries, pricing);
  } else if (index === 1) {
    for (const page of clearance) {
      if (page.canonical !== pricing && !page.clearanceGuide && !new URL(page.canonical).pathname.startsWith('/clearance-guides/')) {
        addClearancePage(entries, page.canonical);
      }
    }
  } else if (index === 3) {
    for (const page of clearance) {
      if (page.clearanceGuide || new URL(page.canonical).pathname.startsWith('/clearance-guides/')) {
        addClearancePage(entries, page.canonical);
      }
    }
  }

  const dates = [];
  const output = entries.map((entry) => {
    const canonical = readLocalCanonical(entry);
    if (name !== imageFeed) {
      if (crawlPaths.has(canonical)) throw new Error('Duplicate canonical across page feeds: ' + canonical);
      crawlPaths.add(canonical);
    }
    const date = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    // Carry only dates validated by the root generator and present in tracked history.
    // Home uses the clearance-visible variant; the default Astro output does not verify its date.
    const keepDate = canonical !== origin + '/' && /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') && history[canonical]?.lastmod === date;
    if (keepDate) dates.push(date);
    const safeEntry = keepDate ? entry : entry.replace(/\s*<lastmod>[^<]*<\/lastmod>/, '');
    if (name !== imageFeed) return '  <url>' + safeEntry + '</url>';

    const images = [...safeEntry.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((match) => match[1]);
    for (const image of images) {
      if (!image.startsWith(origin + '/') || !assetPattern.test(image.slice(origin.length))) throw new Error('Unexpected sitemap image URL: ' + image);
      imageAssets.add(image.slice(origin.length));
    }
    if (canonical !== origin + '/') return '  <url>' + safeEntry + '</url>';

    if (images.includes(origin + homepageImage)) throw new Error('Clearance image already in default source fixture.');
    imageAssets.add(homepageImage);
    const homeTitle = '<image:title>' + escapeXml(homepageTitle) + '</image:title>';
    const extra = '\n    <image:image>\n      <image:loc>' + origin + homepageImage + '</image:loc>\n      ' +
      homeTitle + '\n      <image:caption>' + escapeXml(imageCaption) + '</image:caption>\n    </image:image>';
    return '  <url>' + safeEntry.replace(/(<loc>[^<]+<\/loc>)/, '$1' + extra).replace(/<image:title>[^<]*<\/image:title>/g, homeTitle) + '</url>';
  });

  const imageNamespace = name === imageFeed ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : '';
  xmlByFeed[name] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' + imageNamespace +
    '>\n' + output.join('\n') + '\n</urlset>\n';
  datesByFeed.set(name, dates.sort().at(-1));
}

// Use the same intended-indexability source as the public rendering fixture.
const catalogue = JSON.parse(readFileSync(new URL('public-seo.json', generated), 'utf8'));
const intended = catalogue.filter(({ intendedRobots }) => intendedRobots.split(/[, ]+/).includes('index')).map(({ canonical }) => canonical);
if (crawlPaths.size !== intended.length || intended.some((canonical) => !crawlPaths.has(canonical))) {
  throw new Error('Sitemap and intended canonical catalogue disagree.');
}

function confined(root, target) {
  const rel = relative(root, target);
  if (rel === '..' || rel.startsWith('..' + sep) || resolve(root, rel) !== target) throw new Error('Sitemap asset escaped ' + root);
}

const candidateRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceReal = realpathSync(source);
for (const asset of imageAssets) {
  const from = realpathSync(resolve(source, '.' + asset));
  confined(sourceReal, from);
  const into = resolve(published, '.' + asset);
  confined(published, into);
  stagePublicAsset(candidateRoot, into, from);
}

xmlByFeed['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  childFeeds.map((name) => {
    const latest = datesByFeed.get(name);
    return '  <sitemap>\n    <loc>' + origin + '/' + name + '</loc>\n' +
      (latest ? '    <lastmod>' + latest + '</lastmod>\n' : '') + '  </sitemap>';
  }).join('\n') + '\n</sitemapindex>\n';

mkdirSync(generated, { recursive: true });
writeFileSync(new URL('sitemap-fixture.json', generated), JSON.stringify(xmlByFeed, null, 2) + '\n');
console.log('Staged ' + crawlPaths.size + ' canonical pages and ' + imageAssets.size + ' image assets across ' + childFeeds.length + ' sitemap feeds.');
