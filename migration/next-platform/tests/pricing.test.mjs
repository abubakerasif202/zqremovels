import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateLocalMove, packages } from '../lib/moving-estimate.ts';

test('all standard packages retain approved ex-GST rates and GST-inclusive minimums', () => {
  assert.deepEqual(packages.map((item) => [item.halfHour.ex, item.hourly.inc, item.minimum.inc]), [
    [6500, 14300, 57200], [7500, 16500, 66000], [8900, 19580, 78320],
  ]);
});

test('four and five hours add only one call-out and GST once', () => {
  for (const [key, four, five] of [['small', 71500, 85800], ['large2', 82500, 99000], ['large3', 97900, 117480]]) {
    assert.equal(estimateLocalMove(key, '240').total.inc, four);
    assert.equal(estimateLocalMove(key, '300').total.inc, five);
  }
});

test('time on site is preserved independently of the minimum and half-hour rounding', () => {
  const minimum = estimateLocalMove('small', '60');
  assert.equal(minimum.requestedHours, 1);
  assert.equal(minimum.billedHours, 3);
  assert.equal(minimum.callOut.inc, 14300);
  assert.equal(minimum.total.inc, 57200);
  assert.equal(estimateLocalMove('small', '194').billedHours, 3);
  assert.equal(estimateLocalMove('small', '195').billedHours, 3.5);
});

test('invalid, out-of-range, ambiguous and non-hourly requests are rejected', () => {
  for (const key of ['clearance', 'constructor', '__proto__', ['small'], undefined]) {
    assert.equal(estimateLocalMove(key, '60'), null);
  }
  for (const minutes of ['0', '-1', '0.5', '2e2', '1441', 'Infinity', ['60', '240'], 240, undefined]) {
    assert.equal(estimateLocalMove('small', minutes), null);
  }
});
