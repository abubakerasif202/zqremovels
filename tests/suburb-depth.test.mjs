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

test('West Beach does not list Brighton as a neighbouring suburb', () => {
  assert.doesNotMatch(words(mainText('west-beach')), /Henley Beach South and Brighton/);
});
