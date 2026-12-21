import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const costGuide = 'adelaide-moving-guides/removalists-cost-adelaide';

test('the cost guide works through labelled examples without its own prices and links back', () => {
  const source = fs.readFileSync(path.resolve('site-src/content', costGuide, 'index.html'), 'utf8');
  const section = source.slice(source.indexOf('Two decision examples'), source.indexOf('How to compare moving quotes'));
  assert.ok(section.length > 100, 'the examples exist');
  assert.match(section, /hypothetical/i);
  assert.doesNotMatch(section, /\$\d/);
  assert.match(section, /href="\/removalists-adelaide-prices\/"/);
});

test('the cost guide answers its own cost questions without prices', () => {
  const source = fs.readFileSync(path.resolve('site-src/content', costGuide, 'index.html'), 'utf8');
  assert.equal(source.match(/class="faq-item/g)?.length, 3);
  for (const question of [/shorter drive mean a cheaper move/, /3-man crew lower the total/, /call-out fee part of the minimum/]) {
    assert.match(source, question);
  }
  assert.doesNotMatch(source.slice(source.indexOf('faq-list')), /\$\d/);
});
