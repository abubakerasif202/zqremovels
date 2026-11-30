import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { movingRates } from '../site-src/data/business.mjs';

// GST-inclusive rate first, ex-GST rate labelled, for each published package.
const publishedRates = [movingRates.smallTruck, movingRates.twoMenAndTruck, movingRates.threeMenAndTruck];

const dist = (file) => readFileSync(path.join('site-dist', file), 'utf8');

function schema(html) {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => {
      const data = JSON.parse(json);
      return data['@graph'] || [data];
    });
}

test('published full-rate summaries include all approved tiers', () => {
  for (const file of ['pricing.md', 'llms-full.txt']) {
    const text = dist(file);
    for (const rate of publishedRates) assert.ok(text.includes(rate), `${file} is missing ${rate}`);
  }
  const page = dist('removalists-adelaide-prices/index.html');
  const answer = schema(page).find((node) => node['@type'] === 'FAQPage').mainEntity
    .find(({name}) => name === 'What are the published ZQ Removals rates?').acceptedAnswer.text;
  for (const rate of publishedRates) assert.ok(answer.includes(rate), `FAQ answer is missing ${rate}`);
});

test('moving-company schema stays consistent while service and article nodes describe their own pages', () => {
  const guide = dist('adelaide-moving-guides/removalists-cost-adelaide/index.html');
  const office = schema(dist('office-removals-adelaide/index.html'));
  const companies = [schema(dist('index.html')), schema(guide), office]
    .map((nodes) => nodes.find((node) => [].concat(node['@type']).includes('MovingCompany')));
  for (const company of companies) {
    assert.ok(company);
    assert.equal(company.serviceType, undefined);
    assert.deepEqual(company.areaServed, companies[0].areaServed);
  }
  assert.ok(office.find((node) => node['@type'] === 'Service').serviceType);
  assert.equal(schema(guide).find((node) => node['@type'] === 'Article').headline,
    guide.match(/<h1[^>]*>([^<]+)<\/h1>/i)[1]);
});

test('sitemap keeps geographic and non-geographic entries separate and excludes recurring brand art', () => {
  const suburbs = dist('sitemap-suburbs.xml');
  assert.doesNotMatch(suburbs, /removalists-adelaide-prices|removalists-queens-park/);
  assert.match(suburbs, /removalists-grange/);
  assert.match(dist('sitemap-pages.xml'), /removalists-adelaide-prices/);
  assert.match(dist('sitemap-services.xml'), /removalists-queens-park/);
  assert.doesNotMatch(dist('sitemap-images.xml'), /ab-digital-solutions-watermark|brand-logo-96/);
});

test('service templates use honest illustrative art instead of old contact sheets', () => {
  const pairs = [
    ['packing-services-adelaide', 'zq-service-premium'],
    ['furniture-removalists-adelaide', 'zq-service-premium'],
    ['office-removals-adelaide', 'zq-operations-premium'],
    ['interstate-removals-adelaide', 'zq-interstate-premium'],
    ['removalists-adelaide-hills', 'zq-local-premium'],
  ];
  for (const [route, asset] of pairs) {
    const img = dist(route + '/index.html').match(new RegExp('<img[^>]*src="/media/' + asset + '\\.webp"[^>]*>', 'i'))?.[0];
    assert.ok(img, route);
    assert.match(img, /alt="Illustration of /i, route);
  }
  assert.doesNotMatch(dist('sitemap-images.xml'), /\/(?:interstate-route|office-relocation|packing-station|furniture-wrapping|local-move)-hero\.webp/);
});

test('flagged suburb intros are distinct and house-prep guide links to its own service', () => {
  for (const [slug, detail] of [
    ['grange', /street parking|kerb space/], ['west-beach', /airport side|airport-side/],
    ['st-peters', /large pieces|furniture measurements/], ['linden-park', /driveway slope|driveway grade/],
    ['goodwood', /shared driveway|shared access/], ['woodcroft', /shed|garage/],
  ]) {
    const html = dist('removalists-' + slug + '/index.html');
    const intro = html.match(/<p class="lede">([\s\S]*?)<\/p>/)?.[1];
    assert.ok(intro, slug);
    assert.match(intro, detail, slug);
  }
  assert.match(dist('adelaide-moving-guides/prepare-house-move-adelaide/index.html'),
    /href="\/house-removals-adelaide\/"/);
});


// Regression guard: an in-flow notice revealed late shifted the whole page (CLS 0.14-0.33 with slow JavaScript).
test('the first-visit privacy notice is revealed during parsing, directly after its markup', () => {
  const home = dist('index.html');
  const banner = home.indexOf('data-consent-banner aria-label');
  const end = home.indexOf('</section>', banner);
  assert.ok(banner > 0 && end > banner);
  const next = home.slice(end + '</section>'.length, end + 600);
  assert.match(next, /^\s*(?:<!--[\s\S]*?-->\s*)?<script>if \(!window\.__zqConsentChoice\) document\.querySelector\('\[data-consent-banner\]'\)\.hidden = false;<\/script>/);
});

test('no moving guide places an H2 ahead of its H1', () => {
  for (const slug of ['removalists-cost-adelaide', 'office-relocation-checklist-adelaide', 'prepare-house-move-adelaide', 'best-time-to-move-adelaide']) {
    const main = dist('adelaide-moving-guides/' + slug + '/index.html').match(/<main[\s\S]*?<\/main>/i)[0];
    assert.ok(main.indexOf('<h1') >= 0 && main.indexOf('<h1') < main.indexOf('<h2'), slug);
  }
});

test('the privacy notice adds no heading ahead of the H1 and stays closed on redirect stubs', () => {
  const home = dist('index.html');
  assert.doesNotMatch(home.slice(0, home.indexOf('<h1')), /<h2[\s>]/i);
  const stubs = readdirSync('site-dist', { recursive: true })
    .filter((file) => String(file).endsWith('.html'))
    .map((file) => dist(String(file)))
    .filter((html) => /http-equiv="refresh"/i.test(html));
  assert.ok(stubs.length > 0, 'expected redirect stubs in the build');
  for (const stub of stubs) {
    assert.doesNotMatch(stub, /querySelector\('\[data-consent-banner\]'\)\.hidden = false/);
  }
});

// All moving scenes in media/ are generated artwork, so visitors must be told they are not job photography.
test('generated moving scenes are visibly disclosed as illustrations', () => {
  const scene = /\ssrc="\/media\/(?:zq-(?:local|service|operations|interstate)-premium|home-local-hero-branded)\.webp"/;
  let framed = 0;
  for (const file of readdirSync('site-dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html'))) {
    const html = dist(file);
    for (const [figure] of html.matchAll(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*<\/figure>/g)) {
      if (!scene.test(figure)) continue;
      framed += 1;
      assert.match(figure, /class="[^"]*\bzq-illustrated\b/, file);
      assert.match(figure, /<span class="zq-illustration-label">Illustration<\/span>/, file);
    }
    // Standalone noindex Astro pages skip the generator; they need the note only if they show a scene.
    const needsNote = html.includes('footer-bottom') && (scene.test(html) || !/name="robots" content="noindex/.test(html));
    if (needsNote) assert.match(html, /illustrations, not photographs of ZQ staff or completed jobs/, file);
  }
  assert.ok(framed > 20, `expected framed scenes, found ${framed}`);
});
