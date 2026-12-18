import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clearanceReleasePages, renderClearanceShell } from '../site-src/data/clearance-pages.mjs';

const source = readFileSync(new URL('../site-src/content/clearance/quote.html', import.meta.url), 'utf8');
const quotePage = clearanceReleasePages(true).find(page => page.output.startsWith('get-clearance-quote/'));

test('clearance quote form supports structured property type, access, keep-items and mobile tel keypad without destination fields', () => {
  for (const field of ['propertyType', 'access', 'retain']) {
    assert.match(source, new RegExp(`name="${field}"`), `missing ${field} in source`);
  }
  assert.match(source, /name="phone"[^>]*inputmode="tel"/);
  assert.match(source, /href="\/property-clearance-adelaide\/#clearance-planner"/);
  assert.match(source, /photos are not uploaded/i);

  const previewHtml = renderClearanceShell(source, { ...quotePage, clearanceLive: false });
  const previewForm = previewHtml.match(/<form data-clearance-enquiry[\s\S]*?<\/form>/)[0];
  for (const field of ['propertyType', 'access', 'retain']) {
    assert.match(previewForm, new RegExp(`<(?:input|select)\\b[^>]*name="${field}"[^>]*\\bdisabled\\b`), `${field} must be disabled in preview`);
  }

  const liveHtml = renderClearanceShell(source, { ...quotePage, clearanceLive: true });
  const liveForm = liveHtml.match(/<form data-clearance-enquiry[\s\S]*?<\/form>/)[0];
  for (const field of ['propertyType', 'access', 'retain']) {
    assert.match(liveForm, new RegExp(`name="${field}"`), `${field} missing in live form`);
    assert.doesNotMatch(liveForm, new RegExp(`<(?:input|select)\\b[^>]*name="${field}"[^>]*\\bdisabled\\b`), `${field} must be enabled in live form`);
  }
  const names = [...liveForm.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g)].map(m => m[1]);
  for (const name of names) {
    assert.doesNotMatch(name, /destination|dropoff|drop-off|delivery|moveto|to_?suburb|to_?address|toaddress/i);
  }
});

test('clearance-quote.mjs sets local min date on requiredDate without breaking existing layout contracts', () => {
  const script = readFileSync(new URL('../clearance-quote.mjs', import.meta.url), 'utf8');
  assert.match(script, /requiredDate/);
  assert.match(script, /\.min\s*=/);
  assert.doesNotMatch(script, /dataLayer|gtag|fbq|zq_quote_submitted|generate_lead|trackForm|analytics/i);
  assert.doesNotMatch(script, /form\.hidden\s*=\s*false/);
});

test('premium-site.css stacks quote-package-option rate cleanly on narrow 320px phones', () => {
  const css = readFileSync(new URL('../premium-site.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width:\s*374px\)[\s\S]*?\.quote-package-option:has\(\.quote-package-rate\)[\s\S]*?\.quote-package-rate\s*\{[^}]*grid-column:\s*2/);
});
