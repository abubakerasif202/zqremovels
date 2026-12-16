import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = JSON.parse(readFileSync('site-src/pages.json', 'utf8'));
const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
const sources = new Set([
  ...redirects.map(rule => rule.source),
  ...pages.filter(page => page.layout === 'redirect').map(page => '/' + page.output.replace(/index\.html$/, '')),
]);

test('refresh stubs point directly to final destinations', () => {
  for (const page of pages.filter(page => page.refresh)) {
    const target = new URL(page.refresh.split(/url=/i)[1], page.canonical).pathname;
    assert.ok(!sources.has(target), page.output + ' -> ' + target);
  }
});

test('supporting resources link directly to relevant suburbs', () => {
  const routes = {
    'gawler': ['furniture-removalists-adelaide', 'removalists-elizabeth', 'removalists-salisbury'],
    'andrews-farm': ['packing-services-adelaide', 'removalists-salisbury', 'removalists-mawson-lakes'],
    'munno-para': ['furniture-removalists-adelaide', 'removalists-salisbury', 'removalists-golden-grove'],
    'woodcroft': ['packing-services-adelaide', 'furniture-removalists-adelaide', 'interstate-removals-adelaide'],
    'mount-barker': ['packing-services-adelaide', 'interstate-removals-adelaide', 'removalists-linden-park'],
    'burnside': ['furniture-removalists-adelaide', 'removalists-st-peters', 'removalists-hyde-park'],
  };
  for (const [suburb, origins] of Object.entries(routes)) {
    const target = '/removalists-' + suburb + '/';
    assert.ok(!sources.has(target), target);
    assert.ok(readFileSync('site-dist' + target + 'index.html', 'utf8').includes('rel="canonical" href="https://zqremovalsadelaide.com.au' + target + '"'), target);
    for (const origin of origins) {
      const html = readFileSync('site-dist/' + origin + '/index.html', 'utf8');
      const links = html.split(/Supporting Resources<\/p>|Choose the page that matches your move\./)[1]?.split('</section>')[0];
      assert.ok(links?.includes('href="' + target + '"'), origin + ' -> ' + target);
    }
  }
});
