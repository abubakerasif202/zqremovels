import assert from 'node:assert/strict';
import { randomBytes, randomInt } from 'node:crypto';
import { test } from 'node:test';
import { bookingTokenPattern, createLocalBookingDatabase } from '../lib/booking-local-postgres.ts';

test('booking fixture refuses absent, hosted, or unrelated database settings', () => {
  assert.equal(createLocalBookingDatabase({}), null);
  assert.equal(createLocalBookingDatabase({ ZQ_BOOKING_LOCAL_DB: 'postgres' }), null);
  assert.equal(createLocalBookingDatabase({ VERCEL: '1', ZQ_BOOKING_LOCAL_DB: 'zq_booking_rehearsal_321defabcdef' }), null);
});

test('disposable booking adapter serializes overlap and preserves terminal state', async () => {
  const database = createLocalBookingDatabase();
  assert.ok(database, 'Set ZQ_BOOKING_LOCAL_DB to the dedicated disposable fixture');
  // Choose a random future slot without depending on an empty database.
  const minute = 60_000;
  const slot = new Date((Math.floor(Date.now() / minute) + randomInt(60 * 24 * 20, 60 * 24 * 360)) * minute).toISOString();
  const admits = await Promise.all([database.hold(slot, 240), database.hold(slot, 240)]);
  const hold = admits.find((entry) => entry.status === 'held');
  assert.ok(hold);
  assert.equal(admits.filter((entry) => entry.status === 'conflict').length, 1);
  assert.match(hold.token, bookingTokenPattern);
  assert.ok(Date.parse(hold.expiresAt) > Date.now());
  assert.equal(await database.act(randomBytes(32).toString('hex'), 'confirm'), null);
  assert.equal(await database.act(hold.token, 'confirm'), 'confirmed');
  assert.equal(await database.act(hold.token, 'confirm'), 'confirmed');
  assert.equal(await database.act(hold.token, 'cancel'), 'cancelled');
  assert.equal(await database.act(hold.token, 'confirm'), 'cancelled');
  assert.equal(await database.act(hold.token, 'cancel'), 'cancelled');
});
