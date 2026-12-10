// Pure pricing arithmetic shared by the generator, site.js (bundled by esbuild) and the tests.
// It holds no business amounts: the owner-confirmed rates live in site-src/data/business.mjs.
// Every amount is an integer number of cents, and GST is applied exactly once, to an ex-GST amount.

const GST_DIVISOR = 10; // Australian GST is 10% of the GST-exclusive price.

function assertCents(value, label) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${label} must be a non-negative whole number of cents, received ${value}`);
  }
}

export function gstOnExCents(exCents) {
  assertCents(exCents, 'ex-GST amount');
  return Math.round(exCents / GST_DIVISOR);
}

// { ex, gst, inc } for one ex-GST amount. Callers pass the ex-GST subtotal, so GST is never added to an inc amount.
export function priceLines(exCents) {
  const gst = gstOnExCents(exCents);
  return { ex: exCents, gst, inc: exCents + gst };
}

// $143, $71.50, $195.80, $1,250.40: no decimals for whole dollars, otherwise two decimals.
export function formatMoney(cents) {
  assertCents(cents, 'amount');
  const dollars = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const remainder = cents % 100;
  return remainder === 0 ? `$${dollars}` : `$${dollars}.${String(remainder).padStart(2, '0')}`;
}

// "$71.50 per 30 minutes inc GST ($65 ex GST)": the GST-inclusive figure leads; the ex-GST figure follows, labelled.
export function incExPhrase(lines, unit) {
  return `${formatMoney(lines.inc)} ${unit} inc GST (${formatMoney(lines.ex)} ex GST)`;
}

// Homepage inventory calculator tiers. The vehicle names, capacities and hour floors predate the GST correction and
// are kept unchanged; every tier uses a large-truck package (no load is mapped to the small truck).
export const CALCULATOR_TIERS = Object.freeze([
  { maxM3: 16, truckName: '4.5T Truck + 2 Men', truckCapacity: 20, packageKey: 'large2', minBaseHours: 2.0, m3PerHour: 5.0 },
  { maxM3: 28, truckName: '8-Tonne Pantech + 2 Men', truckCapacity: 35, packageKey: 'large2', minBaseHours: 3.0, m3PerHour: 5.5 },
  { maxM3: 45, truckName: '10-12T Heavy Pantech + 3 Men', truckCapacity: 50, packageKey: 'large3', minBaseHours: 4.0, m3PerHour: 6.5 },
  { maxM3: Infinity, truckName: 'Semi-Trailer / Multiple Trips + 3 Men', truckCapacity: 65, packageKey: 'large3', minBaseHours: 5.5, m3PerHour: 7.0 },
]);

// The standard hourly moving policy. Individually quoted and clearance jobs do not use it.
export const minimumBookingHours = 3;
export const callOutHours = 1;
export const CALL_OUT_HALF_HOURS = callOutHours * 2;

export function calculateMovingEstimate({ requestedHours, ratePerHalfHour } = {}) {
  if (!Number.isFinite(requestedHours) || requestedHours <= 0) return null;
  assertCents(ratePerHalfHour, 'half-hour rate');
  // Preserve the inventory estimator's nearest-half-hour estimate convention.
  // The written quote confirms actual part-increment treatment.
  const billedHalfHours = Math.max(minimumBookingHours * 2, Math.round(requestedHours * 2));
  return {
    requestedHours,
    billedHalfHours,
    billedHours: billedHalfHours / 2,
    hourly: priceLines(ratePerHalfHour * 2),
    callOut: priceLines(CALL_OUT_HALF_HOURS * ratePerHalfHour),
    minimum: priceLines((minimumBookingHours * 2 + CALL_OUT_HALF_HOURS) * ratePerHalfHour),
    moving: priceLines(billedHalfHours * ratePerHalfHour),
    total: priceLines((billedHalfHours + CALL_OUT_HALF_HOURS) * ratePerHalfHour),
  };
}

export const CALCULATOR_ACCESS_HOURS = Object.freeze({ easy: 0, stairs: 0.75, lift: 0.5, steep: 0.5 });

// Indicative calculator estimate. `ratesExCents` maps a package key to its ex-GST cents per 30 minutes.
// Returns null when nothing is selected. The low and high totals each carry { ex, gst, inc } cents, with GST
// applied once to the ex-GST subtotal: (time on site + call-out) half-hours x rate. Packing is not included.
export function calculatorEstimate({ totalM3, access = 'easy', ratesExCents }) {
  if (!Number.isFinite(totalM3) || totalM3 <= 0) return null;
  const tier = CALCULATOR_TIERS.find((candidate) => totalM3 <= candidate.maxM3);
  const ratePerHalfHour = ratesExCents?.[tier.packageKey];
  assertCents(ratePerHalfHour, `${tier.packageKey} rate`);
  const baseHours = Math.max(tier.minBaseHours, totalM3 / tier.m3PerHour);
  const accessHours = CALCULATOR_ACCESS_HOURS[access] ?? 0;
  const minHours = Math.max(2.0, Math.round((baseHours + accessHours - 0.4) * 2) / 2);
  const maxHours = Math.max(minHours + 1.0, Math.round((baseHours + accessHours + 0.6) * 2) / 2);
  const low = calculateMovingEstimate({ requestedHours: minHours, ratePerHalfHour });
  const high = calculateMovingEstimate({ requestedHours: maxHours, ratePerHalfHour });
  return {
    truckName: tier.truckName,
    truckCapacity: tier.truckCapacity,
    packageKey: tier.packageKey,
    fillPct: Math.min(100, Math.round((totalM3 / tier.truckCapacity) * 100)),
    minHours,
    maxHours,
    billedMinHours: low.billedHours,
    billedMaxHours: high.billedHours,
    hourly: low.hourly,
    minimum: low.minimum,
    callOut: low.callOut,
    low: low.total,
    high: high.total,
  };
}
