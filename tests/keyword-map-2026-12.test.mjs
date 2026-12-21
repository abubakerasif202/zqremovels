import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeKeywordPage, measureKeyword } from '../scripts/keyword-audit.mjs';

// Keyword map applied 2026-12-03 (odd/tasks/keyword-map-2026-12.md, S1/S4/S6).
// Each page owns one primary keyword; secondary phrases go in the H1 or description, never stacked in the title.
const dist = path.resolve('site-dist');
const page = (output) => {
  const html = fs.readFileSync(path.join(dist, output), 'utf8');
  const meta = (attr, name) => html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`, 'i'))?.[1]?.replaceAll('&amp;', '&');
  return { html, audit: analyzeKeywordPage(html), ogTitle: meta('property', 'og:title'), twitterTitle: meta('name', 'twitter:title') };
};
const has = (text, phrase) => measureKeyword(text, phrase).occurrences > 0;

const expectations = [
  { output: 'services/piano-movers-adelaide/index.html', primary: 'piano movers Adelaide',
    // The title stays on the S6 owner wording ("Assessed Case by Case"); the secondary term goes in the description.
    title: 'Piano Movers Adelaide | Assessed Case by Case | ZQ', description: ['piano removalists'] },
  { output: 'adelaide-to-perth-removals/index.html', primary: 'Adelaide to Perth removalists',
    title: 'Adelaide to Perth Removalists | Interstate Movers', h1: ['Adelaide to Perth removalists'] },
  { output: 'adelaide-to-canberra-removals/index.html', primary: 'Adelaide to Canberra removalists',
    title: 'Adelaide to Canberra Removalists | Interstate Movers', h1: ['Adelaide to Canberra removalists'] },
  { output: 'removalists-adelaide-hills/index.html', primary: 'Adelaide Hills removalists',
    title: 'Adelaide Hills Removalists | Access-Planned Movers', description: ['Adelaide Hills removals'], h1: ['removalists Adelaide Hills'] },
  { output: 'office-removals-adelaide/index.html', primary: 'office removalists Adelaide',
    title: 'Office Removalists Adelaide | Weekend & After-Hours | ZQ', description: ['Weekend and after-hours', 'written quote'] },
  { output: 'cheap-removalists-adelaide/index.html', primary: 'cheap removalists Adelaide', h1: ['cheap removalists Adelaide'] },
  { output: 'removalists-northern-adelaide/index.html', primary: 'Northern Adelaide removalists',
    title: 'Northern Adelaide Removalists | Northern Suburbs Movers', description: ['northern suburbs'] },
  { output: 'removalists-southern-adelaide/index.html', primary: 'removalists Southern Adelaide',
    title: 'Removalists Southern Adelaide | Southern Suburbs Movers', description: ['southern suburbs'] },
  { output: 'contact-us/index.html', primary: 'removalists Adelaide quote',
    title: 'Removalists Adelaide Quote | Request a Moving Quote' },
  { output: 'same-day-removalists-adelaide/index.html', primary: 'same day removalists Adelaide', description: ['last minute removalists'] },
  { output: 'removalists-adelaide-prices/index.html', primary: 'removalists Adelaide prices', h1: ['removalists Adelaide prices', 'hourly rates'] },
];

for (const expected of expectations) {
  test(`keyword map: ${expected.output} carries "${expected.primary}"`, () => {
    const { audit, ogTitle, twitterTitle } = page(expected.output);
    assert.ok(audit, `${expected.output} must be indexable`);
    assert.equal(audit.primaryKeyword.toLowerCase(), expected.primary.toLowerCase(), 'primary keyword is assigned in keyword-audit.mjs');
    assert.equal(audit.targetSource, 'assigned');
    assert.ok(audit.placement.title, `title "${audit.title}" lacks "${expected.primary}"`);
    if (expected.title) assert.equal(audit.title, expected.title);
    assert.ok(audit.title.length <= 60, `title is ${audit.title.length} chars`);
    assert.equal(ogTitle, audit.title);
    assert.equal(twitterTitle, audit.title);
    assert.ok(audit.description.length <= 160, `description is ${audit.description.length} chars`);
    for (const phrase of expected.description || []) assert.ok(has(audit.description, phrase), `description lacks "${phrase}": ${audit.description}`);
    assert.equal(audit.h1s.length, 1, 'exactly one H1');
    for (const phrase of expected.h1 || []) assert.ok(has(audit.h1s[0], phrase), `H1 "${audit.h1s[0]}" lacks "${phrase}"`);
  });
}

// S4: assessed work (piano, office, interstate) never advertises a package rate in its title or description.
test('keyword map: assessed pages carry no package rate in title or description', () => {
  for (const output of ['services/piano-movers-adelaide/index.html', 'office-removals-adelaide/index.html',
    'adelaide-to-perth-removals/index.html', 'adelaide-to-canberra-removals/index.html']) {
    const { audit } = page(output);
    assert.doesNotMatch(`${audit.title} ${audit.description}`, /\$\d/, output);
  }
});

test('keyword map: prices page answers "how much do removalists cost in Adelaide" in its FAQ', () => {
  const { html } = page('removalists-adelaide-prices/index.html');
  assert.match(html, /How much do removalists cost in Adelaide\?/);
  assert.equal((html.match(/"@type":\s*"FAQPage"/g) || []).length, 1, 'one FAQPage block');
});

test('pricing, planning and urgent routes offer distinct next steps', () => {
  const rates = page('removalists-adelaide-prices/index.html');
  const guide = page('adelaide-moving-guides/removalists-cost-adelaide/index.html');
  const urgent = page('same-day-removalists-adelaide/index.html');
  const office = page('office-removals-adelaide/index.html');
  assert.match(rates.audit.title, /Removalists Adelaide Prices/);
  assert.match(guide.audit.title, /What Affects Removalist Costs/);
  assert.match(guide.html, /href="\/removalists-adelaide-prices\/"[^>]*>published Adelaide truck and crew rates/);
  assert.match(rates.html, /href="\/adelaide-moving-guides\/removalists-cost-adelaide\/"[^>]*>Moving cost guide: what drives moving time/);
  assert.match(urgent.html, /href="tel:\+61433819989"[^>]*>Call to check availability/);
  assert.match(office.html, /href="\/contact-us\/#quote-form"[^>]*>send us your office move brief/);
});
