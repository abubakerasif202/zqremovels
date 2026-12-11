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

test('the visible preview form cannot submit or expose provider configuration', () => {
  const html = renderClearanceShell(source, { ...quotePage, clearanceLive: false });
  const form = html.match(/<form data-clearance-enquiry[\s\S]*?<\/form>/)[0];
  assert.doesNotMatch(form, /\baction=|access_key|web3forms/i);
  assert.match(form, /<button[^>]*data-clearance-submit disabled hidden/);
  // Every contact field is disabled in the preview, so no customer data can be entered or posted.
  for (const field of form.matchAll(/<(?:input|textarea)\b[^>]*data-clearance-private[^>]*>/g)) {
    assert.match(field[0], /\bdisabled\b/, field[0]);
  }
  assert.doesNotMatch(html, /api\.web3forms\.com/);
});

test('the published form keeps the approved provider fallback and its own consent requirement', () => {
  const html = renderClearanceShell(source, { ...quotePage, clearanceLive: true });
  const form = html.match(/<form data-clearance-enquiry[\s\S]*?<\/form>/)[0];
  assert.match(form, /action="https:\/\/api\.web3forms\.com\/submit"/);
  assert.match(form, /name="redirect"/);
  assert.match(form, /name="consent" required/);
  assert.doesNotMatch(form, /disabled data-clearance-private/);
});

test('the clearance script has no analytics or advertising code', () => {
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /dataLayer|gtag|fbq|zq_quote_submitted|generate_lead|trackForm|analytics/i);
});

test('the enquiry script no longer reveals the form after first paint', () => {
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /form\.hidden\s*=\s*false/);
  // Hiding the form after a confirmed submission is still expected.
  assert.match(script, /form\.hidden\s*=\s*true/);
});
