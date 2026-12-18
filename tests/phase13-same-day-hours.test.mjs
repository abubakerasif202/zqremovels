import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner decision 2026-12-18: ZQ takes same-day, weekend and after-hours enquiries 24/7, subject to crew and truck
// availability. No guarantee, no cut-off time and no surcharge may be published.
const html = readFileSync('site-dist/same-day-removalists-adelaide/index.html', 'utf8');
const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
const text = main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('same-day page body states 24/7 enquiries including weekends and after hours', () => {
  assert.match(text, /weekend/i);
  assert.match(text, /after[- ]hours/i);
  assert.match(text, /24 hours|around the clock|any time of day/i);
});

test('same-day page keeps availability conditional and invents no cut-off or surcharge', () => {
  assert.match(text, /subject to (crew and truck )?availability|depends on a truck and crew being free/i);
  assert.doesNotMatch(text, /guaranteed? same[- ]day|we guarantee/i);
  assert.doesNotMatch(text, /cut-?off (time )?(is|of)|before \d{1,2}(:\d\d)? ?(am|pm)/i);
  assert.doesNotMatch(text, /surcharge|after-hours (rate|fee|loading)|weekend (rate|fee|loading)/i);
});
