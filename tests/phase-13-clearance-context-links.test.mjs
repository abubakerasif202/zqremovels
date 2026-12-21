import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const review = path.resolve('node_modules/.cache/zq-clearance-preview');
const main = (slug) => {
  const html = fs.readFileSync(path.join(review, slug, 'index.html'), 'utf8');
  return html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'));
};

test('moving pages link to the matching clearance service from their own copy', () => {
  execFileSync(process.execPath, ['scripts/build-site.mjs', '--clearance-review'], { stdio: 'ignore' });
  for (const [slug, link] of [
    ['removalists-adelaide', /<a href="\/property-clearance-adelaide\/">property clearance in Adelaide<\/a>/],
    ['furniture-removalists-adelaide', /<a href="\/furniture-disposal-adelaide\/">unwanted furniture disposal<\/a>/],
    ['packing-services-adelaide', /<a href="\/downsizing-services-adelaide\/">downsizing support<\/a>/],
  ]) {
    assert.match(main(slug), link, slug);
  }
});

test('the Adelaide hub links to the services index from its own copy', () => {
  const source = fs.readFileSync(path.resolve('site-src/content/removalists-adelaide/index.html'), 'utf8');
  assert.match(source, /<a href="\/services\/">all moving services<\/a>/);
});
