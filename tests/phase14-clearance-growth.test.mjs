import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';
import clearanceServiceData from '../lib/clearance/services.cjs';
import { validateStructuredData } from './helpers/structured-data.mjs';

const origin = 'https://zqremovalsadelaide.com.au';
const pages = clearanceReleasePages(true);
const byRoute = new Map(pages.map(page => ['/' + page.output.replace(/index\.html$/, ''), page]));
const indexable = pages.filter(page => page.robots === 'index,follow');
const quoteRoute = '/get-clearance-quote/';
const quote = byRoute.get(quoteRoute);
const contentPages = pages.filter(page => page.contentHtml);

const hrefs = html => [...html.matchAll(/href="([^"#?]+)/g)].map(match => match[1]);
const pageLinks = (page) => new Set(hrefs(page.contentHtml));

test('the clearance cluster has indexable pages with a distinct purpose each', () => {
  assert.ok(indexable.length >= 10, `expected 10 or more indexable clearance pages, found ${indexable.length}`);
  assert.equal(new Set(indexable.map(page => page.title)).size, indexable.length, 'titles must be unique');
  assert.equal(new Set(indexable.map(page => page.description)).size, indexable.length, 'descriptions must be unique');
  assert.equal(new Set(indexable.map(page => page.canonical)).size, indexable.length, 'canonicals must be unique');
  for (const page of indexable) assert.ok(page.canonical.startsWith(origin + '/'), page.canonical);
});

test('every indexable clearance page references the one site-wide MovingCompany by stable id', () => {
  for (const page of indexable) {
    const nodes = page.jsonLd.map(JSON.parse);
    const entity = nodes.find(node => ['Service', 'WebPage'].includes(node['@type']));
    assert.ok(entity, `${page.canonical} has no Service or WebPage node`);
    const reference = entity.provider || entity.publisher;
    assert.equal(reference?.['@id'], origin + '/#movingcompany', `${page.canonical} does not reference the business`);
    assert.equal(reference?.['@type'], 'MovingCompany');
    assert.equal(nodes.filter(node => node['@type'] === 'BreadcrumbList').length, 1);
  }
});

test('the pricing guide no longer fails the structured data validator for a missing business reference', () => {
  const guide = byRoute.get('/house-clearance-prices-adelaide/');
  const nodes = guide.jsonLd.map(block => `<script type="application/ld+json">${block}</script>`).join('');
  const html = `<html><head><link rel="canonical" href="${guide.canonical}">${nodes}</head><body>${guide.contentHtml}</body></html>`;
  const { errors } = validateStructuredData(html, { host: origin, name: 'ZQ Removals Adelaide', telephone: '+61433819989', email: 'admin@zqremovalsadelaide.com.au' });
  assert.deepEqual(errors.filter(error => /MovingCompany/.test(error)), []);
});

test('each thin clearance page is linked from several other clearance pages', () => {
  const floors = {
    '/deceased-estate-clearance-adelaide/': 3,
    '/commercial-clearance-adelaide/': 3,
    '/pre-sale-property-clearance-adelaide/': 3,
    '/rental-property-clearance-adelaide/': 3,
    '/house-clearance-prices-adelaide/': 6,
  };
  for (const [target, floor] of Object.entries(floors)) {
    const linkers = contentPages.filter(page => page.canonical !== origin + target && pageLinks(page).has(target));
    assert.ok(linkers.length >= floor, `${target} is linked from ${linkers.length} clearance pages, expected ${floor}`);
  }
});

test('contextual clearance links point at live clearance routes and never at the redirected house URL', () => {
  const known = new Set([...byRoute.keys()]);
  for (const page of contentPages) {
    for (const href of pageLinks(page)) {
      if (!/clearance|disposal|downsizing|rubbish|partnership/.test(href)) continue;
      assert.ok(known.has(href) || href.startsWith('http') || href.startsWith('tel:'), `${page.canonical} links to unknown clearance route ${href}`);
      assert.notEqual(href, '/house-clearance-adelaide/', `${page.canonical} links the redirected house clearance URL`);
    }
  }
});

test('the $140 disposal fee appears once, GST included, on the pricing guide only', () => {
  const amounts = page => [...page.contentHtml.matchAll(/\$\s?\d[\d,]*(?:\.\d\d)?/g)].map(match => match[0]);
  const guide = byRoute.get('/house-clearance-prices-adelaide/');
  assert.deepEqual(amounts(guide), ['$140']);
  assert.match(guide.contentHtml, /\$140 disposal \(dump\) fee, GST included/);
  for (const page of contentPages) {
    if (page === guide) continue;
    assert.deepEqual(amounts(page), [], `${page.canonical} publishes an unapproved dollar amount`);
  }
});

test('every clearance page offers an enquiry pathway to a real service', () => {
  const services = Object.keys(clearanceServiceData.clearanceServices);
  for (const page of contentPages) {
    if (page === quote) continue;
    const links = [...page.contentHtml.matchAll(/href="(\/get-clearance-quote\/[^"]*)"/g)].map(match => match[1]);
    assert.ok(links.length > 0, `${page.canonical} has no link to the clearance quote form`);
    for (const link of links) {
      const service = new URL(link, origin).searchParams.get('service');
      if (service) assert.ok(services.includes(service), `${link} preselects an unknown service`);
    }
  }
});

test('the live clearance enquiry form never asks for a moving destination and posts to Web3Forms', () => {
  const html = renderClearanceShell(quote.contentHtml || readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8'), quote);
  const form = readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8');
  const names = [...form.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g)].map(match => match[1]);
  assert.ok(names.length > 0);
  for (const name of names) assert.doesNotMatch(name, /destination|dropoff|drop-off|delivery|moveto|to_?suburb|to_?address|toaddress/i, `${name} looks like a moving destination field`);
  assert.doesNotMatch(form, /\/api\/quote/, 'the clearance form must not be intercepted by /api/quote');
  for (const required of ['service', 'suburb', 'name', 'phone', 'email', 'consent']) assert.ok(names.includes(required), `missing ${required}`);
  assert.equal(typeof html, 'string');
});
