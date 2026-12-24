import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse, TEXT_NODE } from 'ultrahtml';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';
import { googleReviews, movingRates } from '../site-src/data/business.mjs';

const distDir = path.resolve('site-dist');

function readDist(route) {
  const file = path.join(distDir, route, 'index.html');
  assert.ok(existsSync(file), `missing build output for /${route}/; run npm run build first`);
  return readFileSync(file, 'utf8');
}

function mainHtml(html) {
  const start = html.indexOf('<main');
  const end = html.lastIndexOf('</main>');
  assert.ok(start >= 0 && end > start, 'page has no <main> element');
  return html.slice(start, end);
}

function visibleText(html) {
  function collect(node) {
    if (node.type === TEXT_NODE) return node.value;
    if (['script', 'style', 'template'].includes(node.name?.toLowerCase())) return '';
    return (node.children ?? []).map(collect).join(' ');
  }

  return collect(parse(html))
    .replace(/&(?:amp|#39|rsquo);/g, entity => entity === '&amp;' ? '&' : "'")
    .replace(/\s+/g, ' ');
}

test('visible text ignores script, style and template content with valid whitespace in end tags', () => {
  const html = '<main>Keep<script>hidden script</script ><style>hidden style</style ><template>hidden template</template><p>Pack &amp; move</p></main>';
  assert.equal(visibleText(html).trim(), 'Keep Pack & move');
  assert.equal(visibleText('<p>&amp;#39; &amp;rsquo;</p>').trim(), '&#39; &rsquo;');
});

function faqSchemaItems(html) {
  const faqPages = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap((match) => {
      const value = JSON.parse(match[1]);
      return Array.isArray(value) ? value : value['@graph'] || [value];
    })
    .filter((node) => [].concat(node['@type'] || []).includes('FAQPage'));
  assert.equal(faqPages.length, 1, 'each page must publish exactly one FAQPage');
  assert.ok(faqPages[0].mainEntity?.length > 0, 'FAQPage must contain questions');
  return faqPages[0].mainEntity;
}

test('Adelaide hub points to pricing and the pricing page explains how to request two movers', () => {
  const hub = mainHtml(readDist('removalists-adelaide'));
  const pricing = moduleHtml(readDist('removalists-adelaide-prices'), 'pricing-package-fit');
  assert.match(hub, /<a href="\/removalists-adelaide-prices\/">Compare truck and crew rates<\/a>/);
  assert.match(visibleText(pricing), /select the large truck with two movers as your preference/);
  assert.match(visibleText(pricing), /Truck and crew availability is confirmed at booking/);
});

function anchorTexts(html, href) {
  return [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .filter(([, target]) => target === href)
    .map(([, , label]) => visibleText(label).trim().toLowerCase());
}

function moduleHtml(html, module) {
  const match = html.match(new RegExp(`<section[^>]*data-generated-module="${module}"[^>]*>([\\s\\S]*?)</section>`));
  assert.ok(match, `missing ${module} section`);
  return match[1];
}

// Household truck package prices, as published on the pricing page.
const householdRatePatterns = [
  movingRates.smallTruck,
  movingRates.twoMenAndTruck,
  movingRates.threeMenAndTruck,
].map((rate) => new RegExp(rate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

// Search-presentation values from the main build before the phase 7 content changes.
// Includes all 11 routes changed by PR #149 plus the homepage and office redirect.
// Evaluate the experiment around 2026-12-31 or when sufficient finalised GSC data is available.
const FROZEN_SEARCH_PRESENTATION = {
  'services/piano-movers-adelaide': {
    title: 'Piano Movers Adelaide | Assessed Case by Case | ZQ',
    description: 'Piano movers Adelaide, assessed case by case. Send the piano type, dimensions, photos and access details so our piano removalists can confirm a quote.',
    h1: 'Piano Movers Adelaide',
  },
  'adelaide-to-perth-removals': {
    title: 'Adelaide to Perth Removalists | Interstate Movers',
    description: 'Adelaide to Perth removalists with inventory review, packing notes, pickup access checks and Perth delivery planning before quoting.',
    h1: 'Adelaide to Perth Removalists',
  },
  'adelaide-to-canberra-removals': {
    title: 'Adelaide to Canberra Removalists | Interstate Movers',
    description: 'Adelaide to Canberra removalists with inventory review, packing notes, pickup access checks and Canberra delivery planning before quoting.',
    h1: 'Adelaide to Canberra Removalists',
  },
  'removalists-adelaide-hills': {
    title: 'Adelaide Hills Removalists | Local Hills Removals | ZQ',
    description: 'Adelaide Hills removals & removalists for Stirling, Mount Barker, Hahndorf, Crafers & Aldgate. Steep driveways & truck access planned first. Get a quote.',
    h1: 'Removalists Adelaide Hills with Access Planning',
  },
  'removalists-northern-adelaide': {
    title: 'Northern Adelaide Removalists | Northern Suburbs Movers',
    description: 'Northern Adelaide removalists across the northern suburbs: Salisbury, Elizabeth, Munno Para, Smithfield, Blakeview, Mawson Lakes & Gawler. Get a quote.',
    h1: 'Northern Adelaide removalists for family homes and estates.',
  },
  'removalists-southern-adelaide': {
    title: 'Removalists Southern Adelaide | Southern Suburbs Movers',
    description: 'Southern Adelaide removalists for family homes, coastal and southern suburbs, business moves and interstate routes from Marion to Noarlunga.',
    h1: 'Southern Adelaide removalists for coastal, family, and interstate moves.',
  },
  'office-removals-adelaide': {
    title: 'Office Removalists Adelaide | Business Relocations | ZQ',
    description: 'Commercial office movers in Adelaide for desks, dismantling, lift & dock access. After-hours & weekend moves subject to availability. Get a written quote.',
    h1: 'Office Removalists Adelaide',
  },
  'services/office-removals-adelaide': {
    title: 'Office Removals Adelaide Redirect | ZQ Removals',
    description: 'Redirecting to the canonical Adelaide office removals and business relocation page.',
    h1: 'Redirecting',
  },
  'same-day-removalists-adelaide': {
    title: 'Same Day Removalists Adelaide | Last-Minute & Urgent | ZQ',
    description: 'Need same-day or last minute removalists in Adelaide? Call 0433 819 989 (24/7 enquiries) to check truck & crew availability for urgent, short-notice moves.',
    h1: 'Same Day Removalists Adelaide',
  },
  'cheap-removalists-adelaide': {
    title: 'Cheap Removalists Adelaide | From $71.50/30 Min inc GST | ZQ',
    description: 'Affordable Adelaide removalists from $71.50/30 min inc GST (2 men $82.50). 3-hour minimum + 1-hour call-out fee. Clear written quotes.',
    h1: 'Cheap removalists Adelaide: plan a budget move',
  },
  'removalists-adelaide-prices': {
    title: 'Removalists Adelaide Prices | From $71.50/30min inc GST | ZQ',
    description: 'Adelaide removalist rates inc GST: small truck $71.50, 2 men $82.50, 3 men $97.90/30 min. 3-hour minimum + 1-hour call-out fee. Request a quote.',
    h1: 'Removalists Adelaide prices and hourly rates',
  },
  'contact-us': {
    title: 'Removalists Adelaide Quote | Request a Moving Quote',
    description: 'Request a ZQ Removals quote for Adelaide house moves, furniture removals, office relocations, packing services, and interstate moves.',
    h1: 'Request a moving quote for Adelaide or interstate moves.',
  },
  '': {
    title: 'Removalists Adelaide | From $71.50/30 Min inc GST | ZQ',
    description: `Adelaide removalists rated ${Number(googleReviews.rating).toFixed(1)} from ${googleReviews.reviewCount} Google reviews. Small truck from $71.50 per 30 min inc GST. 3-hour minimum + 1-hour call-out fee.`,
    h1: 'Removalists Adelaide,<br />planned properly.',
  },
};

function meta(html, attribute, name) {
  return html.match(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`))?.[1]?.replaceAll('&amp;', '&');
}

test('title-experiment pages retain their titles and H1s and use the approved pricing descriptions', () => {
  for (const [route, expected] of Object.entries(FROZEN_SEARCH_PRESENTATION)) {
    const html = readDist(route);
    const label = `/${route}`;
    assert.equal(html.match(/<title>([^<]*)<\/title>/)?.[1].replaceAll('&amp;', '&'), expected.title, `${label} title`);
    assert.equal(meta(html, 'name', 'description'), expected.description, `${label} description`);
    assert.equal(meta(html, 'property', 'og:title'), expected.title, `${label} og:title`);
    assert.equal(meta(html, 'property', 'og:description'), expected.description, `${label} og:description`);
    assert.equal(meta(html, 'name', 'twitter:title'), expected.title, `${label} twitter:title`);
    assert.equal(meta(html, 'name', 'twitter:description'), expected.description, `${label} twitter:description`);
    const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => match[1]);
    assert.deepEqual(h1s, [expected.h1], `${label} H1`);
  }
});

test('office page has a commercial quote CTA, says jobs are quoted in writing and shows no household truck price', () => {
  const html = readDist('office-removals-adelaide');
  const main = mainHtml(html);
  const text = visibleText(main);
  assert.match(main, /<a[^>]*href="\/contact-us\/#quote-form"[^>]*>[^<]*commercial quote[^<]*<\/a>/i);
  assert.match(text, /commercial jobs are assessed and quoted in writing/i);
  for (const pattern of householdRatePatterns) assert.doesNotMatch(text, pattern);
  assert.doesNotMatch(text, /\$\s?\d|per 30 min/i);
  // Existing conditional wording for out-of-hours work is kept.
  assert.match(text, /after-hours and weekend office moves can be assessed subject to availability/i);
});

test('office page covers the commercial planning topics in the brief', () => {
  const text = visibleText(mainHtml(readDist('office-removals-adelaide')));
  for (const pattern of [
    /loading zone/i,
    /parking/i,
    /lift booking/i,
    /building access/i,
    /downtime/i,
    /floor-to-floor/i,
    /written quote/i,
    /filing cabinets/i,
    /packing and protection/i,
  ]) {
    assert.match(text, pattern);
  }
});

test('office FAQ schema only describes answers that are visible on the page', () => {
  const html = readDist('office-removals-adelaide');
  const text = visibleText(mainHtml(html)).toLowerCase();
  for (const item of faqSchemaItems(html)) {
    assert.ok(text.includes(item.name.toLowerCase()), item.name);
    assert.ok(text.includes(visibleText(item.acceptedAnswer.text).trim().toLowerCase()), item.name);
  }
});

test('same-day page uses conditional availability wording and never promises availability', () => {
  const html = readDist('same-day-removalists-adelaide');
  const text = visibleText(mainHtml(html));
  assert.doesNotMatch(text, /guarantee|guaranteed|always available|same-day guaranteed|immediate(?:ly)? available/i);
  assert.match(text, /subject to availability/i);
  assert.match(text, /availability depends on our current schedule/i);
  assert.match(text, /0433 819 989/);
  const questions = faqSchemaItems(html).map((item) => item.name);
  for (const pattern of [/urgent moving quote/i, /truck and crew/i, /before (?:I|you) call/i]) {
    assert.ok(questions.some((question) => pattern.test(question)), `missing FAQ ${pattern}`);
  }
  for (const item of faqSchemaItems(html)) {
    assert.ok(text.includes(item.acceptedAnswer.text), `${item.name} answer is not visible`);
  }
});

test('cheap and pricing pages link to each other with distinct anchor text and explain their different jobs', () => {
  const cheap = mainHtml(readDist('cheap-removalists-adelaide'));
  const prices = mainHtml(readDist('removalists-adelaide-prices'));
  const cheapToPrices = anchorTexts(cheap, '/removalists-adelaide-prices/');
  const pricesToCheap = anchorTexts(prices, '/cheap-removalists-adelaide/');
  assert.ok(cheapToPrices.length > 0, 'cheap page must link to the pricing page');
  assert.ok(pricesToCheap.length > 0, 'pricing page must link to the cheap page');
  for (const label of cheapToPrices) assert.ok(!pricesToCheap.includes(label), `shared anchor text: ${label}`);
  // In-body explanations of which page answers which question.
  assert.match(moduleHtml(cheap, 'budget-rates-reference'), /href="\/removalists-adelaide-prices\/"/);
  assert.match(moduleHtml(prices, 'pricing-budget-guide'), /href="\/cheap-removalists-adelaide\/"/);
});

// Exercise the production route definitions without enabling the live form or indexing gates.
const clearancePages = new Map(clearanceReleasePages(true).map((page) => [page.output.split('/')[0], page]));
const improvedClearancePages = {
  'deceased-estate-clearance-adelaide': /Keep, move, donate or dispose/,
  'furniture-disposal-adelaide': /What a furniture disposal quote covers/,
  'garage-clearance-adelaide': /Garage and shed access details/,
  'house-clearance-prices-adelaide': /Not part of a standard clearance/,
  'downsizing-services-adelaide': /Prepare a room-by-room handover list/,
};

for (const [slug, heading] of Object.entries(improvedClearancePages)) {
  test(`/${slug}/ has distinct guidance, keeps the clearance quote path and shows no moving package rates`, () => {
    const page = clearancePages.get(slug);
    assert.ok(page, slug);
    // Owner decision 2026-12-18: the $140 disposal fee is the only price published on clearance pages.
    const text = visibleText(page.contentHtml).replace(/\$140 disposal \(dump\) fee/g, '');
    assert.match(text, heading, slug);
    assert.match(page.contentHtml, /href="\/get-clearance-quote\/(?:\?[^"]*)?"/, slug);
    for (const pattern of householdRatePatterns) assert.doesNotMatch(text, pattern, slug);
    assert.doesNotMatch(text, /\$\s?\d|per 30 min|per hour|hourly|small truck|men and a truck/i, slug);
  });
}

test('Salisbury route advice links to the office checklist and interstate service', () => {
  const routeAdvice = mainHtml(readDist('removalists-salisbury'))
    .match(/<section[^>]+data-generated-module="local-route"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(routeAdvice);
  assert.match(routeAdvice, /href="\/adelaide-moving-guides\/office-relocation-checklist-adelaide\/"/);
  assert.match(routeAdvice, /href="\/interstate-removals-adelaide\/"/);
});
