import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveAdelaideSlot } from '../lib/booking-adelaide-time.mjs';

test('Adelaide slots use the correct half-hour standard and daylight offsets', () => {
  assert.deepEqual(resolveAdelaideSlot('2027-07-05T09:00'), {
    status: 'ok', startUtc: '2027-07-04T23:30:00.000Z', offset: '+09:30',
  });
  assert.deepEqual(resolveAdelaideSlot('2027-01-05T09:00'), {
    status: 'ok', startUtc: '2027-01-04T22:30:00.000Z', offset: '+10:30',
  });
});

test('skipped and repeated Adelaide times require explicit alternatives', () => {
  assert.deepEqual(resolveAdelaideSlot('2027-10-03T02:30'), { status: 'nonexistent' });
  assert.deepEqual(resolveAdelaideSlot('2027-04-04T02:30'), {
    status: 'ambiguous',
    candidates: [
      { startUtc: '2027-04-03T16:00:00.000Z', offset: '+10:30' },
      { startUtc: '2027-04-03T17:00:00.000Z', offset: '+09:30' },
    ],
  });
});

test('invalid calendars and supplied offsets are not normalised into a booking time', () => {
  for (const input of ['1890-01-05T09:00', '2027-02-29T12:00', '2027-04-04T24:00', '2027-04-04T12:00+09:30', ['2027-04-04T12:00'], null]) {
    assert.deepEqual(resolveAdelaideSlot(input), { status: 'invalid' });
  }
  assert.equal(resolveAdelaideSlot('2028-02-29T12:00').status, 'ok');
});
