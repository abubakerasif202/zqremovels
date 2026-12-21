import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const main = (slug) => readFileSync(`site-dist/${slug}/index.html`, 'utf8').match(/<main\b[\s\S]*<\/main>/)[0];

for (const [target, sources] of [
  ['/removalists-adelaide-hills/', ['removalists-mitcham', 'removalists-burnside']],
  ['/removalists-gawler/', ['removalists-golden-grove', 'removalists-mawson-lakes', 'interstate-removals-adelaide']],
]) {
  for (const source of sources) {
    test(`${source} links to ${target}`, () => assert.ok(main(source).includes(`href="${target}"`)));
  }
}

test('Hills page lists suburbs near the Hills', () => {
  const html = main('removalists-adelaide-hills');
  const list = html.slice(html.indexOf('Relevant Adelaide suburbs'), html.indexOf('Useful planning guides'));
  for (const slug of ['mount-barker', 'mitcham', 'burnside', 'tea-tree-gully']) assert.ok(list.includes(`/removalists-${slug}/`), slug);
  assert.doesNotMatch(list, /removalists-(glenelg|marion|salisbury|mawson-lakes)\//);
});

test('Mount Barker offers no suburb pages that do not exist', () => {
  assert.doesNotMatch(main('removalists-mount-barker'), /View (Bridgewater|Blackwood|Belair) removalists/);
  assert.ok(!existsSync('site-dist/removalists-bridgewater/index.html'));
});

test('Gawler page explains what an interstate quote needs', () => {
  assert.match(main('removalists-gawler'), /Moving interstate from Gawler needs a route-specific quote/);
});
