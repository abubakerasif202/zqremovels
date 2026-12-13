import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const home = readFileSync(new URL('../site-src/content/index.html', import.meta.url), 'utf8');
const script = readFileSync(new URL('../site.js', import.meta.url), 'utf8');
test('truck cards are a dedicated section after the concise hero', () => {
  const section = home.match(/<section id="truck-selection"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, 'dedicated selection section');
  assert.equal((section.match(/name="hero_truck"/g) || []).length, 2);
  assert.equal((section.match(/class="truck-photo"/g) || []).length, 2);
  assert.match(section, /Illustrative artwork/);
  assert.doesNotMatch(home, /hero-truck-art|truck-wheel/);
  assert.ok(home.indexOf('id="truck-selection"') > home.indexOf('</section>', home.indexOf('class="zqh-hero"')));
  assert.match(home.slice(0, home.indexOf('id="truck-selection"')), /href="#truck-selection"/);
});
test('relocated controls retain one native selection and existing manual-choice guard', () => {
  assert.match(script, /document\.querySelectorAll\('#truck-selection \[name="hero_truck"\]'\)/);
  // A property size only ever produces a suggestion; it never writes the customer's package.
  assert.match(script, /window\.setHeroSize = \(size\) => save\(\{ sizeIndex: Number\(size\) \}\);/);
  assert.match(script, /ensureHiddenField\(form, "truck_preference"/);
});

test('truck artwork shares a mobile-sized diptych without loading the master', () => {
  const images = [...home.matchAll(/<span class="truck-photo">\s*(<img\b[^>]+>)/g)].map(([, tag]) => tag);
  assert.equal(images.length, 2);
  const [small, large] = images;
  const variants = small.match(/\bsrcset="([^"]+)"/)?.[1];
  assert.ok(variants, 'small and large cards need responsive artwork');
  assert.equal(large.match(/\bsrcset="([^"]+)"/)?.[1], variants, 'the two scenes should share one download');

  const candidates = variants.split(', ').map((entry) => entry.split(' '));
  assert.deepEqual(candidates.map(([, width]) => width), ['768w', '1440w', '1760w']);
  for (const [url, width] of candidates) {
    assert.match(url, /^\/media\/truck-selection\/approved-artwork-\d+w\.webp$/);
    assert.ok(statSync(new URL('..' + url, import.meta.url)).size < (width === '768w' ? 80 : 300) * 1024, width);
  }
  for (const image of images) {
    assert.match(image, /\bsrc="\/media\/truck-selection\/approved-artwork-768w\.webp"/);
    assert.match(image, /\bsizes="auto, \(max-width: 700px\)[^"]+"/);
    assert.match(image, /\bwidth="1760" height="880"/);
    assert.match(image, /\bloading="lazy"/);
    assert.match(image, /\bdecoding="async"/);
    assert.doesNotMatch(image, /approved-artwork\.webp/);
  }
  assert.match(small, /\balt="Illustration of a small ZQ moving truck/);
  assert.match(large, /\balt="Illustration of a large ZQ moving truck/);
});
