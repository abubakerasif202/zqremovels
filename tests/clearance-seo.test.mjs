import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const origin = 'https://zqremovalsadelaide.com.au';
const hub = '/property-clearance-adelaide/';
const estate = '/deceased-estate-clearance-adelaide/';
const guide = '/house-clearance-prices-adelaide/';
const pages = clearanceReleasePages(true);
const redirects = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).redirects;

test('clearance pages have distinct intent, indexable canonicals and matching schema', () => {
  for (const [route, title, type, related] of [
    [hub, /^House Clearance Adelaide/, 'Service', [estate, guide]],
    [estate, /^Deceased Estate Clearance Adelaide/i, 'Service', [hub, guide]],
    [guide, /^How Much Does a House Clearance Cost in Adelaide/i, 'WebPage', [hub, estate]],
  ]) {
    const page = pages.find(entry => entry.output === route.slice(1) + 'index.html');
    const canonical = origin + route;
    assert.equal(page.canonical, canonical);
    assert.equal(page.robots, 'index,follow');
    assert.match(page.title, title);
    if (route === estate) assert.match(page.title, / \| ZQ Property Clearance$/);
    if (route === guide) assert.doesNotMatch(page.contentHtml, /free (?:quote|assessment)/i);
    assert.ok(page.title.length <= 60 && page.description.length <= 155);
    assert.equal([...page.contentHtml.matchAll(/<h1>/g)].length, 1);
    const schema = page.jsonLd.map(JSON.parse);
    assert.deepEqual(schema.map(node => node['@type']), [type, 'BreadcrumbList']);
    assert.equal(schema[0].url, canonical);
    if (type === 'Service') assert.equal(schema[0].provider['@id'], origin + '/#movingcompany');
    assert.equal(schema[1].itemListElement.at(-1).item, canonical);
    for (const link of related) assert.ok(page.contentHtml.includes('href="' + link), link);
    assert.match(page.contentHtml, /href="\/get-clearance-quote\/(?:\?service=[a-z-]+)?"/);
    assert.ok(!redirects.some(rule => [route, route.slice(0, -1)].includes(rule.source)));
  }
});

test('the merged house URL permanently redirects and pricing keeps its original URL', () => {
  const slug = 'house-clearance-adelaide';
  assert.ok(!pages.some(page => page.canonical === origin + '/' + slug + '/'));
  assert.ok(!pages.some(page => new URL(page.canonical).pathname.startsWith('/blog/')));
  for (const suffix of ['', '/', '/index.html']) {
    const rule = redirects.find(entry => entry.source === '/' + slug + suffix);
    assert.equal(rule?.statusCode, 301);
    assert.equal(rule.destination, origin + hub);
    assert.ok(!redirects.some(entry => entry.source === '/house-clearance-prices-adelaide' + suffix));
  }
});

test('indexed build emits clearance sitemap entries and FAQ schema', { skip: process.env.ZQ_CLEARANCE_INDEXING !== '1' }, () => {
  for (const [route, sitemap] of [[hub, 'services'], [estate, 'services'], [guide, 'pages']]) {
    const html = readFileSync('site-dist' + route + 'index.html', 'utf8');
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    const faq = schemas.filter(node => node['@type'] === 'FAQPage');
    assert.equal(faq.length, 1);
    for (const question of faq[0].mainEntity) {
      assert.ok(html.includes(question.name), question.name);
      assert.ok(question.acceptedAnswer.text);
    }
    const xml = readFileSync('site-dist/sitemap-' + sitemap + '.xml', 'utf8');
    assert.ok(xml.includes('<loc>' + origin + route + '</loc>'), route);
    assert.doesNotMatch(xml, /\/(?:house-clearance-adelaide\/<\/loc>|blog\/)/);
  }
});
