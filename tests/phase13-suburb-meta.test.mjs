import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Tier 1 suburb pages near page one: descriptions must use the snippet space (validator warns below 120 characters)
// and keep the verified pricing policy wording.
for (const slug of ['removalists-medindie', 'removalists-toorak-gardens']) {
  test(`${slug} meta description is 120-160 characters and keeps the pricing policy`, () => {
    const html = readFileSync(`site-dist/${slug}/index.html`, 'utf8');
    const description = html.match(/name="description" content="([^"]*)"/)?.[1] ?? '';
    assert.ok(description.length >= 120 && description.length <= 160, `length ${description.length}: ${description}`);
    assert.match(description, /3-hour minimum \+ 1-hour call-out fee/);
    assert.match(description, /parking and access/i);
  });
}
