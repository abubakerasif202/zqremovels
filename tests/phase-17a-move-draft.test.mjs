import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALCULATOR_TIERS } from '../site-src/data/pricing-math.mjs';
import { clearDraft, contactSizeIndex, contactValues, DRAFT_KEY, emptyDraft, packageReview, readDraft, recommendPackage, writeDraft } from '../site-src/data/move-draft.mjs';

const memoryStorage = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
};

test('a fresh session has no suburbs, scope, size, package or inventory', () => {
  assert.deepEqual(readDraft(memoryStorage()), emptyDraft());
  assert.deepEqual(emptyDraft(), { scope: '', sizeIndex: null, pickup: '', dropoff: '', package: '', reviewed: '', inventory: null });
});

test('customer values round-trip and unknown or corrupt values are dropped', () => {
  const storage = memoryStorage();
  writeDraft(storage, { pickup: 'Glenelg', package: 'large2' });
  writeDraft(storage, { scope: 'local', sizeIndex: 1 });
  assert.equal(readDraft(storage).pickup, 'Glenelg');
  assert.equal(readDraft(storage).package, 'large2');
  assert.equal(readDraft(storage).sizeIndex, 1);
  writeDraft(storage, { package: 'semi', scope: 'moon', sizeIndex: 9 });
  assert.equal(readDraft(storage).package, '');
  assert.equal(readDraft(storage).scope, '');
  assert.equal(readDraft(storage).sizeIndex, null);
  assert.deepEqual(readDraft(memoryStorage({ [DRAFT_KEY]: '{' })), emptyDraft());
  clearDraft(storage);
  assert.deepEqual(readDraft(storage), emptyDraft());
});

test('example data stored by the previous calculator is never restored', () => {
  const storage = memoryStorage({ 'zq-calculator-v1': JSON.stringify({ quantities: { bed_king: 1 }, preset: '3bed' }) });
  assert.deepEqual(readDraft(storage), emptyDraft());
});

test('a blocked storage never throws', () => {
  const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
  assert.deepEqual(readDraft(blocked), emptyDraft());
  assert.doesNotThrow(() => writeDraft(blocked, { pickup: 'x' }));
  assert.doesNotThrow(() => clearDraft(blocked));
});

test('inventory volume outranks property size and follows the calculator tiers', () => {
  assert.equal(recommendPackage({}), '');
  assert.equal(recommendPackage({ sizeIndex: 1 }), 'large2');
  assert.equal(recommendPackage({ sizeIndex: 1, volume: 31.4 }), 'large3');
  for (const tier of CALCULATOR_TIERS.filter((tier) => Number.isFinite(tier.maxM3))) {
    assert.equal(recommendPackage({ volume: tier.maxM3 }), tier.packageKey);
  }
  assert.equal(recommendPackage({ volume: 31.4, scope: 'interstate' }), 'large3');
  assert.equal(recommendPackage({ sizeIndex: 0, scope: 'office' }), 'large2', 'no small truck for assessed moves');
});

test('the 31.4 m3 conflict is reported without changing the selection', () => {
  const review = packageReview({ selected: 'large2', recommended: 'large3', reviewed: '' });
  assert.deepEqual(review, { conflict: true, status: 'Suggestion differs, not yet reviewed' });
  assert.equal(packageReview({ selected: 'large2', recommended: 'large3', reviewed: 'large2:large3' }).status, 'Customer kept their selection after seeing the suggestion');
  assert.equal(packageReview({ selected: 'large2', recommended: 'large3', reviewed: 'large2:small' }).status, 'Suggestion differs, not yet reviewed', 'a new recommendation needs a new review');
  assert.deepEqual(packageReview({ selected: 'large3', recommended: 'large3' }), { conflict: false, status: 'Selection matches the suggestion' });
  assert.deepEqual(packageReview({ selected: 'recommend', recommended: 'large3' }), { conflict: false, status: 'Customer asked ZQ to recommend' });
  assert.deepEqual(packageReview({ selected: '', recommended: '' }), { conflict: false, status: '' });
});

test('contact form values never guess an ambiguous move type or size', () => {
  assert.deepEqual(contactValues({ ...emptyDraft(), scope: 'local', sizeIndex: 0 }), { move_scope: '', move_size: '' });
  assert.deepEqual(contactValues({ ...emptyDraft(), scope: 'interstate', sizeIndex: 2 }), { move_scope: 'interstate-removal', move_size: '4-plus-bedroom' });
  assert.deepEqual(contactValues({ ...emptyDraft(), scope: 'office', sizeIndex: 1 }), { move_scope: 'office-relocation', move_size: '3-bedroom' });
  assert.deepEqual(contactValues({ ...emptyDraft(), sizeIndex: 3 }), { move_scope: '', move_size: 'single-items' });
});

test('a corrected contact size takes precedence over a transferred size', () => {
  assert.equal(contactSizeIndex('single-items', 2), 3);
  assert.equal(contactSizeIndex('2-bedroom', 2), 0);
  assert.equal(contactSizeIndex('not-sure', 2), null);
  assert.equal(contactSizeIndex('', 2), 2);
  assert.equal(contactSizeIndex('4-plus-bedroom', null), null);
});
