import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateClearanceQuote } from '../lib/clearance/pricing.server.mjs';
import { estimateClearanceRange, getPublicEstimatorConfig } from '../lib/clearance/estimator.mjs';

const project = {
  labourExCents: 28000, transportExCents: 10000, equipmentExCents: 5000,
  sortingExCents: 8000, handlingExCents: 4000, accessExCents: 3000,
  subcontractorExCents: 2000, cleaningExCents: 16000,
  wasteLoads: [
    { classification: 'Mixed general', billing: { basis: 'weight', kilograms: 481, perTonneExCents: 35000, minimumExCents: 10000 }, volumeLitres: 1800 },
    { classification: 'Green', billing: { basis: 'volume', litres: 601, perM3ExCents: 22000 }, estimatedKilograms: 240 },
    { classification: 'Mattress', billing: { basis: 'fixed', amountExCents: 5000 } },
    { classification: 'Appliance', billing: { basis: 'fixed', amountExCents: 0 } },
  ],
};
const policy = { grossMarginBps: 2500, gstBps: 1000, contingencyBps: 500 };

test('quote uses gross margin, exact cents, mutually exclusive gate rates and one GST calculation', () => {
  assert.deepEqual(calculateClearanceQuote(project, policy), {
    wasteExCents: 35057, directExCents: 111057, contingencyExCents: 5553,
    approvedResaleCreditExCents: 0, netCostExCents: 116610, exCents: 155480,
    gstCents: 15548, totalCents: 171028,
  });
});

test('rounds a margin floor up and GST half-up, including non-taxable work and disposal minimums', () => {
  const tiny = { ...project, labourExCents: 3, transportExCents: 0, equipmentExCents: 0,
    sortingExCents: 0, handlingExCents: 0, accessExCents: 0, subcontractorExCents: 0,
    cleaningExCents: 0, wasteLoads: [] };
  assert.equal(calculateClearanceQuote(tiny, { ...policy, grossMarginBps: 2500 }).exCents, 6);
  assert.equal(calculateClearanceQuote(tiny, { ...policy, grossMarginBps: 2500 }).gstCents, 1);
  const halfCent = calculateClearanceQuote({ ...tiny, labourExCents: 5 }, { ...policy, contingencyBps: 0, grossMarginBps: 0 });
  assert.equal(halfCent.gstCents, 1);
  const exempt = calculateClearanceQuote({
    ...tiny, wasteLoads: [{ classification: 'Green', billing: { basis: 'volume', litres: 1, perM3ExCents: 2, minimumExCents: 100 } }],
  }, { ...policy, contingencyBps: 0, grossMarginBps: 0, gstBps: 0 });
  assert.deepEqual([exempt.wasteExCents, exempt.gstCents, exempt.totalCents], [100, 0, 103]);
});

test('resale offsets only approved realizable credit, after contingency on direct cost', () => {
  const quote = calculateClearanceQuote({ ...project, resaleCredit: { approved: true, amountExCents: 3030 } }, policy);
  assert.equal(quote.contingencyExCents, 5553);
  assert.equal(quote.netCostExCents, 113580);
  assert.equal(quote.exCents, 151440);
  assert.throws(() => calculateClearanceQuote({ ...project, resaleCredit: { approved: false, amountExCents: 3030 } }, policy), /approved/i);
  assert.throws(() => calculateClearanceQuote({ ...project, resaleCredit: { approved: true, amountExCents: 116610 } }, policy), /credit/i);
});

test('rejects negative, unsafe, fractional and non-finite costs; malformed and ambiguous disposal; invalid margin and tax', () => {
  for (const invalid of [-1, 1.5, NaN, Infinity, '500', Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => calculateClearanceQuote({ ...project, labourExCents: invalid }, policy));
  }
  assert.throws(() => calculateClearanceQuote({ ...project, labourExCents: undefined }, policy));
  for (const grossMarginBps of [-1, 0.5, 10000]) {
    assert.throws(() => calculateClearanceQuote(project, { ...policy, grossMarginBps }), /gross margin/i);
  }
  assert.throws(() => calculateClearanceQuote(project, { ...policy, gstBps: -1 }), /gst/i);
  assert.throws(() => calculateClearanceQuote(project, { ...policy, contingencyBps: Infinity }), /contingency/i);
  assert.throws(() => calculateClearanceQuote({ ...project, wasteLoads: [{ classification: '', billing: { basis: 'fixed', amountExCents: 1 } }] }, policy), /classification/i);
  assert.throws(() => calculateClearanceQuote({ ...project, wasteLoads: [{ classification: 'Mixed', billing: { basis: 'weight', kilograms: 500, perTonneExCents: 1, perM3ExCents: 1 } }] }, policy), /billing/i);
  assert.throws(() => calculateClearanceQuote({ ...project, wasteLoads: [{ classification: 'Mixed', billing: { basis: 'weight', kilograms: 0, perTonneExCents: 100 } }] }, policy), /kilograms/i);
  assert.throws(() => calculateClearanceQuote({ ...project, wasteLoads: [{ classification: 'Mixed', billing: { basis: 'weight', kilograms: 1, perTonneExCents: 100, minimumExCents: null } }] }, policy), /minimum/i);
});

const approved = {
  approved: true, taxBasis: 'gst-inclusive',
  inclusions: ['Agreed loading and transport'], exclusions: ['Restricted items'],
  privateOperatingCostCents: 10,
  ranges: {
    propertySize: { 'two-bedroom': [120000, 200000], 'three-bedroom': [200000, 350000] },
    volume: { 'small': [0, 0], 'large': [30000, 60000] },
    furnishing: { 'lightly-furnished': [0, 0], 'fully-furnished': [10000, 20000] },
    access: { 'level': [0, 0], 'stairs': [10000, 15000] },
    waste: { 'household': [0, 0] },
    largeItems: { 'none': [0, 0], 'several': [10000, 20000] },
    sorting: { 'already-separated': [0, 0], 'sorting-needed': [2000, 4000] },
    cleaning: { 'not-needed': [0, 0], 'requested': [15000, 18000] },
    complexity: { 'straightforward': [0, 0], 'multiple-areas': [2000, 3000] },
  },
};

test('numeric bands remain unavailable until pricing and GST are approved', () => {
  assert.equal(getPublicEstimatorConfig({ ...approved, approved: false }), null);
  assert.equal(getPublicEstimatorConfig({ ...approved, taxBasis: 'unconfirmed' }), null);
});

const selection = {
  propertySize: 'two-bedroom', volume: 'large', furnishing: 'fully-furnished', access: 'stairs',
  waste: 'household', largeItems: 'several', sorting: 'sorting-needed',
  cleaning: 'requested', complexity: 'multiple-areas',
};

test('estimator is disabled without explicit approved GST-inclusive customer config; never passes through private fields', () => {
  assert.equal(estimateClearanceRange(undefined, selection).status, 'disabled');
  assert.equal(estimateClearanceRange({ ...approved, approved: false }, selection).status, 'disabled');
  assert.equal(estimateClearanceRange({ ...approved, taxBasis: 'unconfirmed' }, selection).status, 'disabled');
  assert.equal(Object.hasOwn(getPublicEstimatorConfig(approved), 'privateOperatingCostCents'), false);
  assert.deepEqual(estimateClearanceRange(approved, selection), {
    status: 'indicative', currency: 'AUD', taxBasis: 'gst-inclusive', lowCents: 199000, highCents: 340000,
    inclusions: ['Agreed loading and transport'], exclusions: ['Restricted items'],
  });
  assert.equal(estimateClearanceRange(approved, { ...selection, propertySize: 'three-bedroom' }).lowCents, 279000);
});

test('estimator does not price unsupported or unsure work, and rejects malformed selections or tariffs', () => {
  for (const suspect of ['commercial', 'not-sure']) {
    assert.equal(estimateClearanceRange(approved, { ...selection, propertySize: suspect }).status, 'assessment-required');
  }
  assert.throws(() => estimateClearanceRange(approved, { ...selection, propertySize: 'constructor' }), /propertySize/);
  assert.throws(() => estimateClearanceRange(approved, { ...selection, sorting: undefined }), /sorting/);
  for (const range of [[3, 2], [-1, 2], [1, Infinity], [1, 1.5], [0, 2], [1, 2, 3]]) {
    assert.throws(() => getPublicEstimatorConfig({ ...approved, ranges: { ...approved.ranges, propertySize: { 'two-bedroom': range } } }), /range/i);
  }
});
