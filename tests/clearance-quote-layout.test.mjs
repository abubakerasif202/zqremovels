import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';

const source = readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8');
const quotePage = clearanceReleasePages(true).find(page => page.output.startsWith('get-clearance-quote/'));
const formTag = html => html.match(/<form data-clearance-enquiry[^>]*>/)?.[0];

test('the published and preview enquiry forms are in the initial HTML, not revealed by script', () => {
  for (const clearanceLive of [true, false]) {
    const tag = formTag(renderClearanceShell(source, { ...quotePage, clearanceLive }));
    assert.ok(tag, `form tag (live: ${clearanceLive})`);
    assert.doesNotMatch(tag, /\bhidden\b/);
  }
});

test('the enquiry script no longer reveals the form after first paint', () => {
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /form\.hidden\s*=\s*false/);
  // Hiding the form after a confirmed submission is still expected.
  assert.match(script, /form\.hidden\s*=\s*true/);
});
