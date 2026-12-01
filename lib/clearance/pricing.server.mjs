// @ts-check
import assert from 'node:assert/strict';

const BPS = 10_000;
const MAX_CENTS = 100_000_000;
const MAX_UNITS = 1_000_000;
const COST_FIELDS = /** @type {const} */ ([
  'labourExCents', 'transportExCents', 'equipmentExCents', 'sortingExCents',
  'handlingExCents', 'accessExCents', 'subcontractorExCents', 'cleaningExCents',
]);

/**
 * Exactly one facility rate times the billable quantity. The alternative measured
 * quantity may be recorded on the load, but it never creates a second charge.
 * @typedef {{ basis: 'fixed', amountExCents: number } |
 *   { basis: 'weight', kilograms: number, perTonneExCents: number, minimumExCents?: number } |
 *   { basis: 'volume', litres: number, perM3ExCents: number, minimumExCents?: number }} DisposalBilling
 * @typedef {{ classification: string, billing: DisposalBilling, volumeLitres?: number, estimatedKilograms?: number }} WasteLoad
 * @typedef {{ approved: true, amountExCents: number }} ApprovedResaleCredit
 * @typedef {Record<(typeof COST_FIELDS)[number], number> & { wasteLoads: WasteLoad[], resaleCredit?: ApprovedResaleCredit }} ProjectCosts
 * @typedef {{ grossMarginBps: number, gstBps: number, contingencyBps: number }} PricingPolicy
 */

/** @param {number} value @param {number} minimum @param {number} maximum @param {string} label */
function boundedInteger(value, minimum, maximum, label) {
  assert(Number.isSafeInteger(value) && value >= minimum && value <= maximum,
    `${label} must be a whole number between ${minimum} and ${maximum}`);
  return value;
}

/** @param {number} value @param {string} label */
const cents = (value, label) => boundedInteger(value, 0, MAX_CENTS, label);

/** @param {number} numerator @param {number} denominator */
const ceilRatio = (numerator, denominator) => Math.floor((numerator + denominator - 1) / denominator);

/** @param {DisposalBilling} billing @param {readonly string[]} keys */
function assertBillingFields(billing, keys) {
  assert(Object.keys(billing).every((key) => keys.includes(key)), 'Unexpected disposal billing field');
}

/** @param {WasteLoad} load */
function costWasteLoad(load) {
  assert(load && typeof load.classification === 'string' && load.classification.trim() &&
    load.classification.length <= 80, 'A waste classification is required for each load');
  if (load.volumeLitres !== undefined) boundedInteger(load.volumeLitres, 1, MAX_UNITS, 'Recorded litres');
  if (load.estimatedKilograms !== undefined) boundedInteger(load.estimatedKilograms, 1, MAX_UNITS, 'Estimated kilograms');

  const { billing } = load;
  if (billing?.basis === 'fixed') {
    assertBillingFields(billing, ['basis', 'amountExCents']);
    return cents(billing.amountExCents, 'Fixed disposal fee');
  }

  assert(billing?.basis === 'weight' || billing?.basis === 'volume', 'Choose one disposal billing basis');
  let quantity;
  let rate;
  if (billing.basis === 'weight') {
    assertBillingFields(billing, ['basis', 'kilograms', 'perTonneExCents', 'minimumExCents']);
    quantity = boundedInteger(billing.kilograms, 1, MAX_UNITS, 'Billable kilograms');
    rate = cents(billing.perTonneExCents, 'Disposal rate per tonne');
  } else {
    assertBillingFields(billing, ['basis', 'litres', 'perM3ExCents', 'minimumExCents']);
    quantity = boundedInteger(billing.litres, 1, MAX_UNITS, 'Billable litres');
    rate = cents(billing.perM3ExCents, 'Disposal rate per cubic metre');
  }

  const minimum = billing.minimumExCents === undefined ? 0 : cents(billing.minimumExCents, 'Disposal minimum');
  return Math.max(minimum, ceilRatio(quantity * rate, 1000));
}

/**
 * Internal worksheet only. Inputs are net costs, excluding recoverable GST.
 * This result is a quote calculation, not approval to offer any service.
 * @param {ProjectCosts} project
 * @param {PricingPolicy} policy
 */
export function calculateClearanceQuote(project, policy) {
  assert(project && policy, 'Project costs and pricing policy are required');
  const margin = boundedInteger(policy.grossMarginBps, 0, BPS - 1, 'Target gross margin (basis points)');
  const gst = boundedInteger(policy.gstBps, 0, BPS, 'GST rate (basis points)');
  const contingency = boundedInteger(policy.contingencyBps, 0, BPS, 'Contingency rate (basis points)');
  assert(Array.isArray(project.wasteLoads) && project.wasteLoads.length <= 100, 'Provide up to 100 waste loads');

  const wasteExCents = cents(Array.from(project.wasteLoads, costWasteLoad).reduce((sum, fee) => sum + fee, 0), 'Combined disposal costs');
  const directExCents = cents(COST_FIELDS.reduce((sum, key) => sum + cents(project[key], key), wasteExCents), 'Direct project cost');
  assert(directExCents > 0, 'Direct project cost must be positive');
  const contingencyExCents = ceilRatio(directExCents * contingency, BPS);
  const costBeforeCredit = cents(directExCents + contingencyExCents, 'Project cost before resale credits');

  let approvedResaleCreditExCents = 0;
  if (project.resaleCredit !== undefined) {
    assert(project.resaleCredit?.approved === true, 'Resale credit must be approved');
    approvedResaleCreditExCents = cents(project.resaleCredit.amountExCents, 'Approved resale credit');
    assert(approvedResaleCreditExCents < costBeforeCredit, 'Resale credit cannot erase or exceed the project cost');
  }
  const netCostExCents = costBeforeCredit - approvedResaleCreditExCents;
  const exCents = cents(ceilRatio(netCostExCents * BPS, BPS - margin), 'Ex-GST quote');
  const gstCents = Math.floor((exCents * gst + BPS / 2) / BPS);
  return {
    wasteExCents, directExCents, contingencyExCents, approvedResaleCreditExCents, netCostExCents,
    exCents, gstCents, totalCents: exCents + gstCents,
  };
}
