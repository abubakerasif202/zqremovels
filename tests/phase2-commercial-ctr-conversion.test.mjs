import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ELEMENT_NODE, TEXT_NODE, parse } from 'ultrahtml';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';
import { formatMoney, ratePackages } from '../site-src/data/business.mjs';

const distDir = path.join(process.cwd(), 'site-dist');
const readPage = (rel) => {
  const file = path.join(distDir, rel, 'index.html');
  assert.ok(existsSync(file), `missing built page: ${rel}`);
  return readFileSync(file, 'utf8');
};
const mainHtml = (html) => html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] || '';
const collectText = (node, out = []) => {
  if (!node) return out;
  if (node.type === TEXT_NODE) {
    out.push(node.value);
    return out;
  }
  if (node.type === ELEMENT_NODE && (node.name === 'script' || node.name === 'style')) {
    return out;
  }
  for (const child of node.children || []) collectText(child, out);
  return out;
};
const textOf = (html) => collectText(parse(html)).join(' ').replace(/\s+/g, ' ').trim();
const titleOf = (html) => (html.match(/<title>([^<]*)<\/title>/i)?.[1] || '').replaceAll('&amp;', '&');
const descOf = (html) => (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] || '').replaceAll('&amp;', '&');

test('Phase 2 P1: office-removals-adelaide delivers commercial snippet, 3-way asset separation and northern corridor links', () => {
  const html = readPage('office-removals-adelaide');
  const main = mainHtml(html);
  const text = textOf(main);
  assert.equal(titleOf(html), 'Office Removalists Adelaide | Business Relocations | ZQ');
  assert.ok(titleOf(html).length <= 60);
  assert.ok(descOf(html).length <= 160);
  assert.match(text, /Small office moves/i);
  assert.match(text, /office furniture removal/i);
  assert.match(text, /commercial removalists/i);
  assert.match(text, /business relocation/i);
  assert.match(text, /Separate what moves, what stays and what needs clearing/i);
  assert.doesNotMatch(text, /\$71\.50|\$65\s+ex\s+GST|zero downtime guaranteed|fully insured/i);
  for (const href of ['/removalists-salisbury/', '/removalists-mawson-lakes/', '/removalists-elizabeth/', '/removalists-adelaide-cbd/']) {
    assert.ok(main.includes(`href="${href}"`), `office page should link to ${href}`);
  }
});

test('Phase 2 P2: removalists-adelaide-prices adds mobile GST-inc cards, worked minimums and separates cost guide', () => {
  const prices = readPage('removalists-adelaide-prices');
  const main = mainHtml(prices);
  assert.ok(titleOf(prices).length <= 60);
  assert.ok(descOf(prices).length <= 160);
  assert.match(main, /data-pricing-cards="true"/);
  for (const key of ['small', 'large2', 'large3']) {
    assert.ok(main.includes(formatMoney(ratePackages[key].halfHour.inc)), `missing half-hour inc GST for ${key}`);
    assert.ok(main.includes(formatMoney(ratePackages[key].minimum.inc)), `missing minimum total inc GST for ${key}`);
  }
  assert.match(main, /Small truck minimum worked example/i);
  for (const href of ['/removalists-northern-adelaide/', '/removalists-salisbury/', '/removalists-elizabeth/', '/removalists-munno-para/', '/removalists-adelaide-hills/']) {
    assert.ok(main.includes(`href="${href}"`), `prices page should link to ${href}`);
  }
  const guide = readPage('adelaide-moving-guides/removalists-cost-adelaide');
  assert.match(guide, /Looking for our live price list instead\?/i);
  assert.match(guide, /href="\/removalists-adelaide-prices\/"/);
  assert.match(descOf(guide), /prices page/i);
});

test('Phase 2 P3: same-day-removalists-adelaide uses urgent assessment layout without availability guarantees', () => {
  const html = readPage('same-day-removalists-adelaide');
  const main = mainHtml(html);
  const text = textOf(main);
  assert.equal(titleOf(html), 'Same Day Removalists Adelaide | Last-Minute & Urgent | ZQ');
  assert.ok(titleOf(html).length <= 60);
  assert.ok(descOf(html).length <= 160);
  assert.match(main, /href="tel:\+61433819989"/);
  assert.match(text, /What to have ready before you call/i);
  assert.match(text, /same-day furniture movers/i);
  assert.match(text, /short notice removalists/i);
  assert.match(text, /emergency moving assistance/i);
  assert.match(text, /24 hours a day, 7 days a week/i);
  assert.doesNotMatch(text, /guarantee|guaranteed|always available/i);
});

test('Phase 2 P4: removalists-adelaide-hills uses eager hero, clean canonical links and regional corridor copy', () => {
  const html = readPage('removalists-adelaide-hills');
  const main = mainHtml(html);
  assert.equal(titleOf(html), 'Adelaide Hills Removalists | Local Hills Removals | ZQ');
  assert.ok(titleOf(html).length <= 60);
  assert.ok(descOf(html).length <= 160);
  assert.match(main, /<img[^>]+loading="eager"[^>]+fetchpriority="high"|<img[^>]+fetchpriority="high"[^>]+loading="eager"/i);
  for (const legacy of ['/removalists-bridgewater/', '/removalists-blackwood/', '/removalists-belair/']) {
    assert.ok(!main.includes(`href="${legacy}"`), `Hills page must not link to redirected route ${legacy}`);
  }
  for (const town of ['Stirling', 'Crafers', 'Aldgate', 'Bridgewater', 'Mount Barker', 'Hahndorf', 'Woodside', 'Lobethal', 'Blackwood', 'Belair']) {
    assert.ok(textOf(main).includes(town), `missing Hills town ${town}`);
  }
  assert.ok(main.includes('href="/removalists-mount-barker/"'));
  assert.ok(main.includes('href="/removalists-mitcham/"'));
  assert.ok(main.includes('href="/removalists-burnside/"'));
});

test('Phase 2 P5: clearance release pages include dual CTAs, competitor-gap blocks and strict $140 isolation', () => {
  const pages = clearanceReleasePages(true);
  const bySlug = new Map(pages.map((p) => [p.output.replace(/\/index\.html$/, ''), p]));
  const pricing = bySlug.get('house-clearance-prices-adelaide');
  assert.match(pricing.contentHtml, /Single room vs full house clearance/i);
  assert.match(pricing.contentHtml, /\$140 disposal \(dump\) fee, GST included/i);
  assert.match(pricing.contentHtml, /href="tel:\+61433819989"/);
  assert.match(bySlug.get('deceased-estate-clearance-adelaide').contentHtml, /Authorised contact &amp; retained valuables checklist/i);
  assert.match(bySlug.get('commercial-clearance-adelaide').contentHtml, /Staying on site/i);
  assert.match(bySlug.get('commercial-clearance-adelaide').contentHtml, /Moving to new premises/i);
  assert.match(bySlug.get('furniture-disposal-adelaide').contentHtml, /Single sofa or bulky piece/i);
  assert.match(bySlug.get('rubbish-removal-adelaide').contentHtml, /href="\/white-goods-removal-adelaide\/"/);
  assert.match(bySlug.get('property-clearance-adelaide').contentHtml, /Photo preparation/i);
  for (const entry of pages) {
    if (entry.output !== 'house-clearance-prices-adelaide/index.html') {
      assert.doesNotMatch(textOf(entry.contentHtml || ''), /\$\s*\d/, `unexpected dollar amount in ${entry.output}`);
    }
    if (entry.clearanceGuide) {
      assert.match(entry.contentHtml, /href="tel:\+61433819989"/, `guide missing phone CTA: ${entry.output}`);
    }
  }
});

test('Phase 2 contextual links strengthen Northern Adelaide, Salisbury, Elizabeth, Munno Para, Gawler and Mount Barker', () => {
  const north = mainHtml(readPage('removalists-northern-adelaide'));
  assert.match(textOf(north), /Smithfield/);
  assert.match(textOf(north), /Blakeview/);
  assert.ok(north.includes('href="/office-removals-adelaide/"'));
  assert.ok(north.includes('href="/removalists-adelaide-prices/"'));
  assert.ok(mainHtml(readPage('removalists-salisbury')).includes('href="/office-removals-adelaide/"'));
  assert.ok(mainHtml(readPage('removalists-salisbury')).includes('href="/same-day-removalists-adelaide/"'));
  assert.ok(mainHtml(readPage('removalists-elizabeth')).includes('href="/removalists-adelaide-prices/"'));
  assert.ok(mainHtml(readPage('removalists-munno-para')).includes('href="/removalists-adelaide-prices/"'));
  assert.ok(mainHtml(readPage('removalists-mount-barker')).includes('href="/removalists-adelaide-hills/"'));
  assert.ok(mainHtml(readPage('removalists-adelaide-cbd')).includes('href="/same-day-removalists-adelaide/"'));
});
