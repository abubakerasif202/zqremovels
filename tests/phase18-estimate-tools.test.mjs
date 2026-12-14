import test from 'node:test';
import assert from 'node:assert/strict';
import { ratePackages } from '../site-src/data/business.mjs';
import { calculateMovingEstimate } from '../site-src/data/pricing-math.mjs';
import { estimatePacking, render as renderPacking } from '../site-src/resources/packing.mjs';
import { movingBudget, render as renderBudget } from '../site-src/resources/budget.mjs';
import { matchesArea, render as renderAreaFinder } from '../site-src/resources/area-finder.mjs';

const packingInput = { property: 'unit', rooms: 2, largeFurniture: 3, kitchen: 'typical', fragile: 'some' };

test('packing sizes and materials respond to rooms, kitchen, fragility and furniture', () => {
  assert.deepEqual(estimatePacking(packingInput), { small: 10, medium: 10, large: 2, tape: 2, paper: 3, padding: 3 });
  assert.deepEqual(estimatePacking({ ...packingInput, kitchen: 'none', fragile: 'none', largeFurniture: 0 }),
    { small: 4, medium: 8, large: 2, tape: 1, paper: 0, padding: 0 });
  assert.equal(estimatePacking({ ...packingInput, property: 'house' }).large, 4);
  assert.equal(estimatePacking({ ...packingInput, rooms: 3 }).medium, 14);
  assert.match(renderPacking(), /data-packing-form hidden/);
  assert.match(renderPacking(), /data-packing-results hidden/);
  assert.match(renderPacking(), /not a guaranteed quantity/);
});

test('packing rejects empty, fractional, out-of-range and unknown inputs', () => {
  for (const patch of [{ rooms: '' }, { rooms: 3.2 }, { rooms: 31 }, { largeFurniture: -1 },
    { largeFurniture: Infinity }, { property: 'garage' }, { kitchen: 'oversized' }, { fragile: '' }]) {
    assert.equal(estimatePacking({ ...packingInput, ...patch }), null);
  }
});

test('budget matches the authoritative pricing engine and owner-approved inclusive minimums', () => {
  const publishedMinimums = [57200, 66000, 78320];
  Object.values(ratePackages).forEach((rate, index) => {
    const ratePerHalfHour = rate.halfHour.ex;
    assert.equal(movingBudget(1, ratePerHalfHour).total.inc, publishedMinimums[index]);
    const estimate = movingBudget(4.5, ratePerHalfHour);
    assert.deepEqual(estimate, calculateMovingEstimate({ requestedHours: 4.5, ratePerHalfHour }));
    assert.equal(estimate.total.inc, estimate.moving.ex + estimate.callOut.ex + estimate.total.gst);
  });

  const html = renderBudget({ ratePackages });
  for (const rate of Object.values(ratePackages)) assert.ok(html.includes(`data-rate="${rate.halfHour.ex}"`));
  assert.ok(html.includes('$71.50 per 30 minutes inc GST ($65 ex GST)'));
  assert.ok(html.includes('$82.50 per 30 minutes inc GST ($75 ex GST)'));
  assert.ok(html.includes('$97.90 per 30 minutes inc GST ($89 ex GST)'));
  assert.match(html, /data-budget-form hidden/);
  assert.match(html, /not included and are quoted separately/);
});

test('budget rejects empty, invalid and non-half-hour data', () => {
  for (const hours of [undefined, '', '4', 0, -0.5, 0.25, Infinity, 25]) assert.equal(movingBudget(hours, 6500), null);
  for (const rate of ['', undefined, 0, -1, 1.5, Infinity]) assert.equal(movingBudget(4, rate), null);
});

test('area finder matches suburb and regional names case-insensitively, without claiming a coverage match', () => {
  assert.equal(matchesArea('Munno Para Northern Adelaide', 'MUNNO   PARA'), true);
  assert.equal(matchesArea('Munno Para Northern Adelaide', 'northern munno'), true);
  assert.equal(matchesArea('Area A — North-East', 'area a north east'), true);
  assert.equal(matchesArea('Salisbury', 'salisbury heights'), false);
  assert.equal(matchesArea('Salisbury', '***'), false);
  assert.equal(matchesArea('Salisbury', ''), true);

  const html = renderAreaFinder({ locations: [
    { label: 'Salisbury', href: '/removalists-salisbury/', region: 'Northern Adelaide' },
    { label: 'South & West', href: '/removalists-western-adelaide/' },
  ] });
  assert.match(html, /<a href="\/removalists-salisbury\/">Salisbury<\/a>/);
  assert.match(html, /South &amp; West/);
  assert.match(html, /not a coverage or availability check/);
  assert.match(html, /\/contact-us\/#quote-form/);
  assert.throws(() => renderAreaFinder({ locations: [{ label: 'External', href: '//other.test/' }] }), /canonical internal route/);
});
