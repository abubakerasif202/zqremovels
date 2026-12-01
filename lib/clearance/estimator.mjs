// @ts-check

const MAX_CENTS = 100_000_000;

/** Public input choices only. There are deliberately no built-in price ranges. */
export const ESTIMATOR_OPTIONS = {
  propertySize: { label: 'Property size', options: [
    ['studio', 'Studio'], ['one-bedroom', 'One bedroom'], ['two-bedroom', 'Two bedrooms'],
    ['three-bedroom', 'Three bedrooms'], ['four-bedroom', 'Four bedrooms'], ['five-bedroom', 'Five bedrooms'],
    ['garage-shed', 'Garage or shed'], ['commercial', 'Commercial premises'],
  ] },
  volume: { label: 'Volume to clear', options: [['small', 'A few items'], ['medium', 'Several areas'], ['large', 'Most or all contents']] },
  furnishing: { label: 'Level of furnishing', options: [['lightly-furnished', 'Lightly furnished'], ['fully-furnished', 'Fully furnished']] },
  access: { label: 'Access', options: [['level', 'Level access'], ['lift', 'Lift access'], ['stairs', 'Stairs or difficult access']] },
  waste: { label: 'Main items to clear', options: [
    ['household', 'General household contents'], ['furniture-appliances', 'Furniture and appliances'],
    ['garden', 'Garden waste'], ['mixed', 'Mixed contents'], ['restricted', 'Possibly restricted items'],
  ] },
  largeItems: { label: 'Large items', options: [['none', 'None'], ['one', 'One'], ['several', 'Several']] },
  sorting: { label: 'Sorting', options: [['already-separated', 'Items already separated'], ['sorting-needed', 'Sorting needed']] },
  cleaning: { label: 'Cleaning', options: [['not-needed', 'Not needed'], ['requested', 'Requested']] },
  complexity: { label: 'Project complexity', options: [['straightforward', 'Straightforward'], ['multiple-areas', 'Multiple areas'], ['complex', 'Complex scope']] },
};

/** @typedef {keyof typeof ESTIMATOR_OPTIONS} Factor */
/** @typedef {[lowCents: number, highCents: number]} Range */
/** @typedef {{ approved: true, taxBasis: 'gst-inclusive', inclusions: string[], exclusions: string[], ranges: Record<Factor, Record<string, Range>> }} PublicConfig */

const factors = /** @type {Factor[]} */ (Object.keys(ESTIMATOR_OPTIONS));

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => value != null && typeof value === 'object' && !Array.isArray(value);

/** @param {unknown} value @param {string} label @returns {string[]} */
function approvedTextList(value, label) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 10 ||
    !Array.from(value).every((item) => typeof item === 'string' && item.trim() && item.length <= 200)) {
    throw new TypeError(`Invalid estimator ${label}`);
  }
  return Array.from(value, (item) => item.trim());
}

/** @param {unknown} value */
const isCents = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_CENTS;

/**
 * Copy only recognised customer-safe fields. Never serialize the source object.
 * An absent/unapproved config disables quoting; invalid approved config fails closed.
 * @param {unknown} source
 * @returns {PublicConfig | null}
 */
export function getPublicEstimatorConfig(source) {
  if (!isRecord(source) || source.approved !== true || source.taxBasis !== 'gst-inclusive') return null;
  if (!isRecord(source.ranges)) throw new TypeError('Missing approved estimator ranges');

  const ranges = /** @type {PublicConfig['ranges']} */ ({});
  for (const factor of factors) {
    const selected = source.ranges[factor];
    if (!isRecord(selected)) throw new TypeError(`Missing estimator ranges for ${factor}`);
    const options = Object.fromEntries(ESTIMATOR_OPTIONS[factor].options);
    ranges[factor] = {};
    for (const [key, value] of Object.entries(selected)) {
      if (!Object.hasOwn(options, key) || (factor === 'waste' && key === 'restricted') ||
        !Array.isArray(value) || value.length !== 2 || !isCents(value[0]) || !isCents(value[1]) ||
        value[0] > value[1] || (factor === 'propertySize' && value[0] === 0)) {
        throw new TypeError(`Invalid estimator range for ${factor}.${key}`);
      }
      ranges[factor][key] = [value[0], value[1]];
    }
  }

  return {
    approved: true, taxBasis: 'gst-inclusive',
    inclusions: approvedTextList(source.inclusions, 'inclusions'), exclusions: approvedTextList(source.exclusions, 'exclusions'),
    ranges,
  };
}

/**
 * Calculate from a separately approved GST-inclusive property base and additive customer
 * adjustments. Unknown scope, restricted items or an unpriced combination require assessment.
 * @param {unknown} source
 * @param {unknown} input
 */
export function estimateClearanceRange(source, input) {
  const config = getPublicEstimatorConfig(source);
  if (!config) return /** @type {const} */ ({ status: 'disabled' });
  if (!isRecord(input)) throw new TypeError('Invalid estimator input');

  let lowCents = 0;
  let highCents = 0;
  let canEstimate = true;
  for (const factor of factors) {
    const key = input[factor];
    if (key !== 'not-sure' && (typeof key !== 'string' || !ESTIMATOR_OPTIONS[factor].options.some(([value]) => value === key))) {
      throw new TypeError(`Invalid estimator value for ${factor}`);
    }
    const range = typeof key === 'string' && Object.hasOwn(config.ranges[factor], key) ? config.ranges[factor][key] : undefined;
    if (!range) {
      canEstimate = false;
      continue;
    }
    lowCents += range[0];
    highCents += range[1];
  }

  if (!canEstimate || highCents > MAX_CENTS) return /** @type {const} */ ({ status: 'assessment-required' });
  return /** @type {const} */ ({
    status: 'indicative', currency: 'AUD', taxBasis: config.taxBasis, lowCents, highCents,
    inclusions: config.inclusions, exclusions: config.exclusions,
  });
}
