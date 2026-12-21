import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

for (const [source, target] of [
  ['removalists-northern-adelaide', '/same-day-removalists-adelaide/'],
  ['removalists-elizabeth', '/same-day-removalists-adelaide/'],
  ['furniture-removalists-adelaide', '/same-day-removalists-adelaide/'],
  ['removalists-southern-adelaide', '/cheap-removalists-adelaide/'],
  ['removalists-marion', '/cheap-removalists-adelaide/'],
  ['removalists-prospect', '/cheap-removalists-adelaide/'],
  ['removalists-modbury', '/cheap-removalists-adelaide/'],
]) {
  test(`${source} links to ${target} without availability or discount claims`, () => {
    const html = readFileSync(`site-dist/${source}/index.html`, 'utf8');
    const added = html.match(new RegExp(`<p>[^<]*(?:<a href="(?!${target})[^<]*)?[^<]*<a href="${target}">[^<]*</a>[^<]*</p>`));
    assert.ok(added, 'contextual paragraph with the link');
    assert.doesNotMatch(added[0], /cheapest|discount|guarantee|always available|24\/7/i);
  });
}
