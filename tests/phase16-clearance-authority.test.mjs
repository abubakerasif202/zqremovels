import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const pages = new Map(clearanceReleasePages(true).map(page => [page.output.split('/')[0], page]));
const htmlOf = slug => pages.get(slug).contentHtml;
const textOf = slug => htmlOf(slug).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('clearance hub answers post-move leftover belongings and required quote brief details', () => {
  const hubText = textOf('property-clearance-adelaide');
  const hubHtml = htmlOf('property-clearance-adelaide');
  assert.match(hubText, /What happens to belongings left after moving\?/);
  assert.match(hubText, /What information is needed for a clearance quote\?/);
  assert.match(hubText, /suburb/i);
  assert.match(hubText, /access/i);
  assert.match(hubText, /photos are not uploaded/i);
  assert.match(hubHtml, /href="\/property-clearance-adelaide\/#clearance-planner"/);
});

test('pricing guide identifies items needing individual assessment without adding extra dollar figures', () => {
  const guideHtml = htmlOf('house-clearance-prices-adelaide');
  const guideText = textOf('house-clearance-prices-adelaide');
  assert.match(guideText, /What items require individual assessment\?/);
  assert.match(guideHtml, /href="\/clearance-restricted-items\/"/);
  const amounts = [...guideHtml.matchAll(/\$\s?\d[\d,]*(?:\.\d\d)?/g)].map(m => m[0]);
  assert.deepEqual(amounts, ['$140']);
});

test('service pages answer high-intent customer and competitor-gap questions accurately', () => {
  assert.match(textOf('pre-sale-property-clearance-adelaide'), /How do I clear a house before selling\?/);
  assert.match(textOf('furniture-disposal-adelaide'), /Can unwanted furniture be collected without dropping it off myself\?/);
  assert.match(textOf('garage-clearance-adelaide'), /How do I prepare for a garage clearance\?/);
  assert.match(textOf('garage-clearance-adelaide'), /fixed shelving/i);
  assert.match(textOf('rental-property-clearance-adelaide'), /How do landlords arrange property clearance\?/);
  assert.match(htmlOf('rental-property-clearance-adelaide'), /https:\/\/www\.sa\.gov\.au\/topics\/housing\/renting-and-letting/);
  assert.match(htmlOf('rental-property-clearance-adelaide'), /https:\/\/www\.cbs\.sa\.gov\.au\//);
  assert.match(textOf('commercial-clearance-adelaide'), /office relocation/i);
  assert.match(htmlOf('commercial-clearance-adelaide'), /href="\/office-removals-adelaide\/"/);
});

test('restricted items page cites verified official South Australian government disposal resources', () => {
  const restrictedHtml = htmlOf('clearance-restricted-items');
  assert.match(restrictedHtml, /Official South Australian disposal and safety resources/);
  for (const url of [
    'https://www.asbestos.sa.gov.au/',
    'https://www.whichbin.sa.gov.au/',
    'https://www.greenindustries.sa.gov.au/',
  ]) {
    assert.ok(restrictedHtml.includes(`href="${url}"`), `missing ${url}`);
  }
});

test('clearance planner discovery links cover additional clearance services when served', async () => {
  const { plannerLinksFor } = await import('../site-src/resources/registry.mjs');
  const served = new Set([
    '/property-clearance-adelaide/',
    '/garage-clearance-adelaide/',
    '/rental-property-clearance-adelaide/',
    '/pre-sale-property-clearance-adelaide/',
    '/commercial-clearance-adelaide/',
    '/rubbish-removal-adelaide/',
    '/house-clearance-prices-adelaide/',
  ]);
  for (const route of [...served].filter(r => r !== '/property-clearance-adelaide/')) {
    const entry = plannerLinksFor(route, served);
    assert.ok(entry, `missing planner link for ${route}`);
    assert.ok(entry.links.some(tool => tool.path === '/property-clearance-adelaide/'), route);
  }
  assert.equal(plannerLinksFor('/garage-clearance-adelaide/', new Set()), null);
});

for (const enabled of [false, true]) {
  test(`priority suburb clearance context links follow clearance availability (enabled: ${enabled})`, () => {
    execFileSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      process.argv.push('astro-test');
      const { pages, transformContent } = await import('./scripts/build-site.mjs');
      for (const [suburb, target] of [
        ['gawler', 'garage-clearance-adelaide'],
        ['mawson-lakes', 'rental-property-clearance-adelaide'],
        ['medindie', 'deceased-estate-clearance-adelaide'],
        ['unley-park', 'pre-sale-property-clearance-adelaide'],
      ]) {
        const output = 'removalists-' + suburb + '/index.html';
        const page = pages.find(p => p.output === output);
        assert.ok(page, output);
        const html = transformContent(page.contentHtml, page);
        assert.equal(pages.some(p => p.output === target + '/index.html'), ${enabled}, target);
        assert.equal(html.split('href="/' + target + '/"').length - 1, ${enabled ? 1 : 0}, suburb);
      }
    `], {
      env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'preview', ZQ_CLEARANCE_MODE: enabled ? 'preview' : '' },
    });
  });
}
