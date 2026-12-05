// Suburb pages with their own content. Reads site-dist, so run `npm run build` first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const mainText = (slug) => (readFileSync(`site-dist/removalists-${slug}/index.html`, 'utf8').match(/<main[\s\S]*<\/main>/) || [''])[0];
const words = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');

const expectations = {
  grange: [/City of Charles Sturt/, /Grange and East Grange railway stations|Grange railway line/, /Tennyson/, /Fulham Gardens/, /63\.8%/, /street parking/],
  'west-beach': [/City of West Torrens/, /City of Charles Sturt/, /Glenelg North/, /Adelaide Airport/, /65\.7%/, /airport-side|airport side/],
};

for (const [slug, facts] of Object.entries(expectations)) {
  test(`${slug} has its own sourced local content, not the shared template`, () => {
    const html = mainText(slug);
    const text = words(html);
    assert.match(html, /data-generated-page="suburb-v5"/);
    for (const fact of facts) assert.match(text, fact);
    assert.match(text, /Source: ABS 2021 Census QuickStats/);
    assert.doesNotMatch(text, /humidity|premium coastal homes|shared property styles/i);
    assert.ok(text.split(/\s+/).length > 1100, `${slug} main content is too thin`);
  });
}

// Batch 2: each page cites its council, at least one adjoining suburb or named landmark from Wikipedia, and its own
// ABS 2021 Census QuickStats figures (see the sources comment above each profile in site-src/data/seo-v4.mjs).
const batchTwo = {
  'golden-grove': ['Golden Grove', [/City of Tea Tree Gully/, /The Grove Shopping Centre/, /Greenwith|Wynn Vale/, /85\.1%/]],
  modbury: ['Modbury', [/City of Tea Tree Gully/, /O-Bahn/, /Tea Tree Plaza/, /75\.3%/]],
  'tea-tree-gully': ['Tea Tree Gully', [/City of Tea Tree Gully/, /Perseverance Road/, /Redwood Park|Banksia Park/, /90\.0%/]],
  'henley-beach': ['Henley Beach', [/City of Charles Sturt/, /Henley Square/, /Fulham Gardens/, /22\.1%/]],
  'henley-beach-south': ['Henley Beach South', [/City of Charles Sturt/, /River Torrens/, /West Beach/, /63\.2%/]],
  semaphore: ['Semaphore', [/City of Port Adelaide Enfield/, /Semaphore Road/, /Largs Bay/, /65\.2%/]],
  'st-peters': ['St Peters', [/City of Norwood Payneham (?:&\s*|and\s+)?St Peters/, /St Peters Town Hall/, /Stepney/, /71\.5%/]],
  walkerville: ['Walkerville', [/Town of Walkerville/, /Walkerville Terrace/, /Medindie/, /50\.3%/]],
  'linden-park': ['Linden Park', [/City of Burnside/, /Hay Road/, /Toorak Gardens/, /61\.4%/]],
  'mawson-lakes': ['Mawson Lakes', [/City of Salisbury/, /Mawson Interchange/, /Parafield Gardens|Pooraka/, /66\.5%/]],
  prospect: ['Prospect', [/City of Prospect/, /Prospect Road/, /Medindie/, /67\.9%/]],
  // Batch 3 (Northern Adelaide): sources in zqremovels-worktrees/phase2-research/suburb-facts-batch-3.md.
  'munno-para': ['Munno Para', [/City of Playford/, /Curtis Road/, /Playford Alive/, /Munno Para West|Smithfield Plains/, /85\.1%/, /46\.2%/]],
  elizabeth: ['Elizabeth', [/City of Playford/, /Elizabeth Shopping Centre/, /Mountbatten Square/, /Elizabeth Grove|Elizabeth Park/, /68\.7%/, /52\.9%/]],
  salisbury: ['Salisbury', [/City of Salisbury/, /Parabanks Shopping Centre/, /Salisbury Interchange/, /Paralowie|Brahma Lodge/, /61\.3%/, /42\.2%/]],
};

for (const [slug, [name, facts]] of Object.entries(batchTwo)) {
  test(`${slug} has its own sourced local content, not the shared template`, () => {
    const html = mainText(slug);
    const text = words(html).replace(/\s+/g, ' ');
    assert.match(html, /data-generated-page="suburb-v5"/);
    assert.match(html, /data-generated-module="local-route"/, `${slug} still uses the shared template`);
    for (const fact of facts) assert.match(text, fact, `${slug} is missing ${fact}`);
    assert.ok(text.includes(`Source: ABS 2021 Census QuickStats, ${name} (SA).`), `${slug} is missing its census source line`);
    assert.doesNotMatch(text, /humidity|premium|Researching removalists in|shared property styles/i);
    assert.ok(text.split(/\s+/).length > 1100, `${slug} main content is too thin`);
  });
}

test('West Beach does not list Brighton as a neighbouring suburb', () => {
  assert.doesNotMatch(words(mainText('west-beach')), /Henley Beach South and Brighton/);
});
