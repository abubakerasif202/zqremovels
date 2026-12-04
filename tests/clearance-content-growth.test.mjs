import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

const pages = new Map(clearanceReleasePages(true).map(page => [page.output.split('/')[0], page]));
const text = slug => pages.get(slug).contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const linksTo = (slug, target) => pages.get(slug).contentHtml.includes('href="/' + target + '/"');

test('the estate page answers deceased estate furniture removal without appraisal or resale promises', () => {
  const page = text('deceased-estate-clearance-adelaide');
  assert.match(page, /Deceased estate furniture removal/);
  assert.match(page, /who can approve each list/i);
  assert.match(page, /does not include a valuation and does not promise resale proceeds/i);
  assert.ok(linksTo('deceased-estate-clearance-adelaide', 'furniture-disposal-adelaide'));
});

test('the clearance hub explains full and partial house clearance scope', () => {
  const page = text('property-clearance-adelaide');
  assert.match(page, /Full house clearance or partial\?/);
  assert.match(page, /garage or shed is included only when the written scope lists it/i);
  assert.ok(linksTo('property-clearance-adelaide', 'garage-clearance-adelaide'));
});

test('the garage page covers planning a garage clearance with hazards left undisturbed', () => {
  const page = text('garage-clearance-adelaide');
  assert.match(page, /Planning a garage clearance in Adelaide/);
  assert.match(page, /leave .{0,40}untouched/i);
  assert.ok(linksTo('garage-clearance-adelaide', 'property-clearance-adelaide'));
});

test('the restricted items page explains exclusions, disclosure, retained items and next steps', () => {
  const page = text('clearance-restricted-items');
  for (const item of ['asbestos', 'chemicals', 'fuel', 'cylinders', 'sharps', 'ammunition', 'explosives', 'demolition',
    'batteries', 'mattresses', 'whitegoods', 'pianos', 'safes', 'building materials']) assert.match(page, new RegExp(item, 'i'), item);
  assert.match(page, /licensed asbestos specialist/i);
  assert.match(page, /nothing marked to keep is removed without your written agreement/i);
  assert.ok(linksTo('clearance-restricted-items', 'get-clearance-quote'));
  assert.ok(linksTo('clearance-restricted-items', 'garage-clearance-adelaide'));
});

test('new clearance copy states no prices, rates, speed or unsupported specialist services', () => {
  for (const slug of ['deceased-estate-clearance-adelaide', 'property-clearance-adelaide', 'garage-clearance-adelaide', 'clearance-restricted-items']) {
    assert.doesNotMatch(text(slug), /\$\s?\d|per (?:hour|30)|hourly|same[- ]day|free (?:quote|assessment)|we (?:remove|dispose of) (?:asbestos|hazardous)/i, slug);
  }
});
