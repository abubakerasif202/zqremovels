import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const distDir = path.join(root, 'site-dist');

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

async function buildSite(extraEnv = {}) {
  const previous = new Map();
  for (const [key, value] of Object.entries(extraEnv)) {
    previous.set(key, process.env[key]);
    process.env[key] = value;
  }

  try {
    const buildUrl = pathToFileURL(path.join(root, 'scripts', 'build-site.mjs')).href;
    await import(`${buildUrl}?domination=${Date.now()}${Math.random()}`);
  } finally {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test('homepage metadata, schema, and crawl directives match v4 targets', async () => {
  await buildSite();
  const homepage = readDist('index.html');
  const robots = readDist('robots.txt');
  const sitemapIndex = readDist('sitemap.xml');
  const llms = readDist('llms.txt');
  const servicesSitemap = readDist('sitemap-services.xml');

  const title = homepage.match(/<title>(.*?)<\/title>/)?.[1] || '';
  const description = homepage.match(/<meta name="description" content="([^"]+)"/)?.[1] || '';
  const h1Count = (homepage.match(/<h1\b/gi) || []).length;

  // GST-inclusive small-truck rate (the published rates exclude GST; owner-confirmed 2026-11-30).
  assert.equal(title, 'Removalists Adelaide | From $71.50/30 Min inc GST | ZQ');
  assert.ok(title.length >= 50 && title.length <= 70, `title length out of range: ${title.length}`);
  assert.ok(description.length >= 120 && description.length <= 162, `description length out of range: ${description.length}`);
  assert.equal(h1Count, 1);
  assert.match(homepage, /<link rel="canonical" href="https:\/\/zqremovalsadelaide\.com\.au\/" \/>/);
  assert.match(homepage, /<html\b[^>]*lang="en-AU"[^>]*>/);
  assert.match(homepage, /"@type": "MovingCompany"/);
  assert.match(homepage, /"@type": "MovingCompany"/);
  assert.match(homepage, /"@type": "WebSite"/);
  assert.match(homepage, /<meta property="og:title"/);
  assert.match(homepage, /<meta name="twitter:card"/);
  assert.doesNotMatch(homepage, /<meta name="robots" content="noindex/i);

  assert.ok(llms.includes('ZQ Removals'));
  assert.match(robots, /Sitemap: https:\/\/zqremovalsadelaide\.com\.au\/sitemap\.xml/);
  assert.doesNotMatch(robots, /^LLM:/m);
  assert.match(robots, /# https:\/\/zqremovalsadelaide\.com\.au\/llms\.txt/);
  assert.match(sitemapIndex, /<sitemapindex/);
  assert.match(servicesSitemap, /https:\/\/zqremovalsadelaide\.com\.au\/(services\/)?[a-z-]*removals?-adelaide\//);
});

test('optional tracking remains deferred until the visitor makes a consent choice', async () => {
  await buildSite();
  let homepage = readDist('index.html');
  assert.doesNotMatch(homepage, /googletagmanager\.com\/gtag\/js\?id=/);
  assert.match(homepage, /GTM-N5B9KRS4/);
  assert.doesNotMatch(homepage, /GTM-WJGKPXFL|G-MNHNPP0087|GTM-M63JKBG7/);
  assert.match(homepage, /data-consent-banner/);
  assert.match(homepage, /consent-manager\.mjs/);
  assert.doesNotMatch(homepage, /googletagmanager\.com\/ns\.html/);
  assert.doesNotMatch(homepage, /fbevents\.js/);

  await buildSite({
    VITE_GA_MEASUREMENT_ID: 'G-SEO4TEST1',
    VITE_GTM_ID: 'GTM-SEO4TST',
    VITE_META_PIXEL_ID: '1234567890',
  });
  homepage = readDist('index.html');
  assert.doesNotMatch(homepage, /<script[^>]+src=["']https:\/\/www\.googletagmanager\.com\/gtag\/js/);
  assert.doesNotMatch(homepage, /<script[^>]+src=["']https:\/\/www\.googletagmanager\.com\/gtm\.js/);
  assert.match(homepage, /GTM-N5B9KRS4/);
  assert.doesNotMatch(homepage, /GTM-SEO4TST|GTM-WJGKPXFL|GTM-M63JKBG7/);
  assert.doesNotMatch(homepage, /googletagmanager\.com\/ns\.html/);
  assert.doesNotMatch(homepage, /connect\.facebook\.net\/en_US\/fbevents\.js/);
});

test('mobile nav contrast classes remain explicit after css cleanup', async () => {
  await buildSite();
  const css = readFileSync(path.join(root, 'premium-site.css'), 'utf8')
    .replace(/\s*([{}:;,>])\s*/g, '$1');
  assert.match(css, /\.mobile-nav-link\{/i);
  assert.match(css, /#fff/i);
  assert.match(css, /\.sticky-mobile-cta.*button-secondary\{/i);
  assert.match(css, /overflow-x:clip/i);
  assert.match(css, /body\{[^}]*padding-bottom:calc\(/i);
  assert.match(css, /@media \((max-width:\s*640px|width<=640px)\)/i);
  assert.match(css, /\.home-route-columns details/i);
  assert.match(css, /\.mobile-nav-panel\{[^}]*color:var\(--zq-copy\);[^}]*background:var\(--zq-paper\);/i);
  assert.match(css, /\.nav-panel-link \.nav-link-title\{color:#102b43 !important;|\.nav-panel-link \.nav-link-title\{color:var\(--zq-v2-ink\);/i);
});
