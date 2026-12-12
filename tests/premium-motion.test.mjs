import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = (file) => readFile(new URL(`../site-dist/${file}`, import.meta.url), 'utf8');

test('homepage ships the decorative ticker and truck, hidden from assistive technology', async () => {
  const html = await read('index.html');
  assert.match(html, /<div class="zq-ticker" aria-hidden="true">/);
  assert.match(html, /<div class="zq-road" aria-hidden="true">/);
  const truck = html.slice(html.indexOf('class="zq-road"'), html.indexOf('</svg>', html.indexOf('class="zq-road"')));
  assert.doesNotMatch(truck, /<a\b|<button\b|tabindex/);
});

test('motion survives CSS purging and stays behind the reduced-motion preference', async () => {
  const css = await read('premium-home.min.css');
  for (const name of ['zq-drive', 'zq-ticker', 'zq-rise', 'zq-deal']) {
    assert.match(css, new RegExp(`@keyframes ${name}\\b`), name);
  }
  assert.match(css, /view-timeline-name:\s*--zq-road/);
  assert.match(css, /animation-timeline:\s*--zq-road/);
  const guard = css.lastIndexOf('prefers-reduced-motion:no-preference');
  const guardSpaced = css.lastIndexOf('prefers-reduced-motion: no-preference');
  const start = Math.max(guard, guardSpaced);
  assert.ok(start > 0 && css.indexOf('animation-timeline', start) > start, 'scroll motion must sit inside the guard');
  assert.doesNotMatch(css.slice(start), /infinite/, 'new motion must be finite or scroll driven');
});
