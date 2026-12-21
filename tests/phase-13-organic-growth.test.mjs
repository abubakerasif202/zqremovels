import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const origin = 'https://zqremovalsadelaide.com.au';
const pages = [
  ['removalists-glenelg', /nearest permitted truck space/],
  ['removalists-burnside', /measure the narrowest doorway/],
  ['removalists-malvern', /measure the gate opening/],
  ['adelaide-moving-guides/estimate-moving-volume-adelaide', /Record item sizes and quantities/],
  ['office-removals-adelaide', /Weekend and after-hours moves subject to availability/],
  ['office-removals-adelaide', /Get a written quote for relocating desks, workstations and office equipment/],
  ['removalists-adelaide-hills', /Can a moving truck turn around/],
  ['same-day-removalists-adelaide', /truck and crew availability and access before confirming/],
  ['removalists-adelaide-prices', /call-out fee separately from the minimum moving time/],
  ['office-removals-adelaide', /Request a written office moving quote/],
  ['house-removals-adelaide', /House Removalists in Adelaide/],
  ['removalists-adelaide-prices', /Compare the right rates for your move/],
  ['removalists-adelaide-prices', /Compare small- and large-truck packages below/],
  ['removalists-adelaide-hills', /photograph the steepest part/],
  ['removalists-salisbury', /distance from the loading bay to the unit/],
  ['removalists-adelaide', /Adelaide Moving Services &amp; Suburb Guide/],
];
for (const [slug, expected] of pages) {
  test(`Phase 13 generated content and canonical for ${slug}`, () => {
    const html = readFileSync(`site-dist/${slug}/index.html`, 'utf8');
    assert.match(html, expected);
    assert.ok(html.includes(`<link rel="canonical" href="${origin}/${slug}/"`));
  });
}

test('office schema keeps household truck rates out of the commercial offer', () => {
  const html = readFileSync('site-dist/office-removals-adelaide/index.html', 'utf8');
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => {
      const data = JSON.parse(json);
      return data['@graph'] ?? [data];
    });
  const service = nodes.find(node => node['@type'] === 'Service');
  assert.match(service.offers.description, /assessed and quoted in writing/i);
  assert.doesNotMatch(service.offers.description, /\$|per 30 min|call-out/i);
});
