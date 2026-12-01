import assert from 'node:assert/strict';
import test from 'node:test';
import { likelyAutomated, summarise, windowRows } from '../scripts/gsc-weekly-report.mjs';

test('CTR comes from summed clicks and impressions, and position is weighted by impressions', () => {
  const result = summarise([
    { clicks: 1, impressions: 1, position: 1, ctr: 1 },
    { clicks: 0, impressions: 99, position: 11, ctr: 0 },
  ]);
  assert.deepEqual(result, { clicks: 1, impressions: 100, ctr: 0.01, position: 10.9 });
});

test('an empty selection reports no CTR or position instead of zero', () => {
  assert.deepEqual(summarise([]), { clicks: 0, impressions: 0, ctr: null, position: null });
});

test('a window is inclusive and works for both daily row shapes', () => {
  const rows = [{ date: '2026-11-01' }, { start_date: '2026-11-02' }, { date: '2026-11-03' }];
  assert.equal(windowRows(rows, '2026-11-02', '2026-11-03').length, 2);
});

test('only click-free days with three or more equally counted phrasings are flagged', () => {
  const day = (date, counts, clicks = 0) => counts.map((impressions, index) => (
    { start_date: date, query: 'unley park phrase ' + index, impressions, clicks: index === 0 ? clicks : 0, position: 10 }));
  const rows = [
    ...day('2026-11-01', [3, 3, 4]),
    ...day('2026-11-02', [3, 9, 4]),
    ...day('2026-11-03', [3, 3]),
    ...day('2026-11-04', [3, 3, 3], 1),
    // The same phrasing split by device must be added together before comparing.
    ...day('2026-11-05', [1, 2, 2]), { start_date: '2026-11-05', query: 'unley park phrase 0', impressions: 1, clicks: 0, position: 10 },
  ];
  assert.deepEqual(likelyAutomated(rows, 'unley park'), { impressions: 16, flaggedDays: 2, comparableDays: 4 });
});

test('each device is judged on its own so one device cannot hide the pattern on another', () => {
  const phrases = (device, counts) => counts.map((impressions, index) => (
    { start_date: '2026-11-01', device, query: 'hyde park phrase ' + index, impressions, clicks: 0, position: 10 }));
  const rows = [...phrases('DESKTOP', [4, 4, 4]), ...phrases('MOBILE', [1, 7, 2])];
  assert.deepEqual(likelyAutomated(rows, 'hyde park'), { impressions: 12, flaggedDays: 1, comparableDays: 2 });
});
