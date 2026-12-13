import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

test('general clearance CTAs preselect nothing and service CTAs name their own service', () => {
  const pages = Object.fromEntries(clearanceReleasePages(true).map((page) => [page.output.split('/')[0], page]));
  const all = Object.values(pages).map((page) => page.contentHtml || '').join('\n');
  assert.doesNotMatch(all, /\?service=full\b/);
  assert.match(pages['property-clearance-adelaide'].contentHtml, /href="\/get-clearance-quote\/"/);
  assert.match(pages['garage-clearance-adelaide'].contentHtml, /href="\/get-clearance-quote\/\?service=garage-shed"/);
  assert.match(pages['furniture-disposal-adelaide'].contentHtml, /href="\/get-clearance-quote\/\?service=furniture"/);
});
