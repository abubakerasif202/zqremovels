// The one moving draft shared by the homepage tools and the enquiry form. It holds only values the customer entered or
// chose: no examples, no recommendations and no name, phone or email.
import { CALCULATOR_TIERS } from './pricing-math.mjs';

export const DRAFT_KEY = 'zq-move-draft-v1';
const SCOPES = ['local', 'interstate', 'office'];
const PACKAGE_KEYS = ['small', 'large2', 'large3', 'recommend'];
// Indexed like the homepage size buttons: 1-2 bed unit, 3 bed house, 4+ bed family, few heavy items.
const SIZE_PACKAGES = ['small', 'large2', 'large3', 'small'];
// "1-2 Bed Unit" covers two different enquiry options, so it is left for the customer to pick.
const SIZE_VALUES = ['', '3-bedroom', '4-plus-bedroom', 'single-items'];
const CONTACT_SIZE_INDEX = new Map([
  ['studio-1-bedroom', 0], ['2-bedroom', 0], ['3-bedroom', 1],
  ['4-plus-bedroom', 2], ['single-items', 3],
]);
const SCOPE_VALUES = { interstate: 'interstate-removal', office: 'office-relocation' };

export const emptyDraft = () => ({ scope: '', sizeIndex: null, pickup: '', dropoff: '', package: '', reviewed: '', inventory: null });

function sanitise(value) {
  const draft = { ...emptyDraft(), ...(value && typeof value === 'object' ? value : {}) };
  const text = (field) => (typeof field === 'string' ? field.slice(0, 120) : '');
  const inventory = draft.inventory;
  return {
    scope: SCOPES.includes(draft.scope) ? draft.scope : '',
    sizeIndex: SIZE_PACKAGES[draft.sizeIndex] ? draft.sizeIndex : null,
    pickup: text(draft.pickup),
    dropoff: text(draft.dropoff),
    package: PACKAGE_KEYS.includes(draft.package) ? draft.package : '',
    reviewed: text(draft.reviewed),
    inventory: inventory && Number.isFinite(inventory.volume) && inventory.volume > 0 ? inventory : null,
  };
}

export function readDraft(storage) {
  try {
    return sanitise(JSON.parse(storage.getItem(DRAFT_KEY) || 'null'));
  } catch {
    return emptyDraft();
  }
}

export function writeDraft(storage, patch) {
  const next = sanitise({ ...readDraft(storage), ...patch });
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    // Storage restrictions must not interrupt the enquiry.
  }
  return next;
}

export function clearDraft(storage) {
  try {
    storage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}

// A suggestion only, never a capacity guarantee. Listed inventory is better evidence than a property size.
export function recommendPackage({ volume = 0, sizeIndex = null, scope = '' } = {}) {
  const suggested = volume > 0
    ? CALCULATOR_TIERS.find((tier) => volume <= tier.maxM3).packageKey
    : SIZE_PACKAGES[sizeIndex] || '';
  return suggested === 'small' && (scope === 'interstate' || scope === 'office') ? 'large2' : suggested;
}

export const reviewToken = (selected, recommended) => `${selected}:${recommended}`;

export function packageReview({ selected = '', recommended = '', reviewed = '' }) {
  if (selected === 'recommend') return { conflict: false, status: 'Customer asked ZQ to recommend' };
  if (!selected || !recommended) return { conflict: false, status: '' };
  if (selected === recommended) return { conflict: false, status: 'Selection matches the suggestion' };
  return {
    conflict: true,
    status: reviewed === reviewToken(selected, recommended)
      ? 'Customer kept their selection after seeing the suggestion'
      : 'Suggestion differs, not yet reviewed',
  };
}

export function contactValues(draft) {
  return { move_scope: SCOPE_VALUES[draft.scope] || '', move_size: SIZE_VALUES[draft.sizeIndex] || '' };
}

export function contactSizeIndex(value, draftSizeIndex) {
  if (draftSizeIndex === null) return null;
  return value ? CONTACT_SIZE_INDEX.get(value) ?? null : draftSizeIndex;
}
