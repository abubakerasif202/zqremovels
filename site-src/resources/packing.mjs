import { rememberEstimate } from './estimate-storage.mjs';

const propertyProfiles = new Map([
  ['studio', { small: 2, medium: 3, large: 1 }],
  ['unit', { small: 2, medium: 4, large: 1 }],
  ['house', { small: 3, medium: 4, large: 2 }],
]);
const kitchenCartons = new Map([['none', 0], ['light', 2], ['typical', 4], ['full', 7]]);
const fragileCartons = new Map([['none', 0], ['some', 2], ['many', 5]]);

function validCount(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// A shopping-list heuristic, never a packing recommendation for a particular load.
export function estimatePacking({ property, rooms, largeFurniture, kitchen, fragile }) {
  const profile = propertyProfiles.get(property);
  if (!profile || !validCount(rooms, 1, 30) || !validCount(largeFurniture, 0, 100)
    || !kitchenCartons.has(kitchen) || !fragileCartons.has(fragile)) return null;

  const extraKitchen = kitchenCartons.get(kitchen);
  const extraFragile = fragileCartons.get(fragile);
  const cartons = {
    small: profile.small * rooms + extraKitchen + extraFragile,
    medium: profile.medium * rooms + Math.ceil(extraKitchen / 2),
    large: profile.large * rooms,
  };
  return {
    ...cartons,
    tape: Math.ceil(Object.values(cartons).reduce((total, count) => total + count, 0) / 18),
    paper: extraKitchen + extraFragile ? Math.ceil((extraKitchen + extraFragile) / 2) : 0,
    padding: largeFurniture,
  };
}

const materials = {
  small: 'Small cartons',
  medium: 'Medium cartons',
  large: 'Large cartons',
  tape: 'Tape rolls',
  paper: 'Packing paper (kg)',
  padding: 'Furniture pads or covers',
};

export function render() {
  return `<h2>Packing materials estimator</h2>
  <p>Build a shopping list from the rooms you’re packing, the kitchen, fragile items and any furniture needing protection. This is an adjustable planning estimate, not a guaranteed quantity.</p>
  <p>Start with a room-by-room inventory. The estimate starts with 6–9 cartons per room depending on property type, then adds cartons for kitchen and fragile items. It assumes roughly one tape roll per 18 cartons and one pad or cover per large furniture piece. Use smaller cartons for heavier items.</p>
  <form data-packing-form hidden>
    <div class="planning-fields">
      <label>Property type<select name="property" required>
        <option value="">Select a property type</option><option value="studio">Studio or compact unit</option>
        <option value="unit">Apartment or unit</option><option value="house">House or townhouse</option>
      </select></label>
      <label>Rooms to pack, excluding kitchen<input name="rooms" type="number" min="1" max="30" step="1" inputmode="numeric" required></label>
      <label>Large furniture pieces needing protection<input name="largeFurniture" type="number" min="0" max="100" step="1" inputmode="numeric" value="0" required></label>
      <label>Kitchen packing<select name="kitchen"><option value="none">None</option><option value="light">Light</option><option value="typical">Typical</option><option value="full">Full cabinets and pantry</option></select></label>
      <label>Additional fragile items<select name="fragile"><option value="none">None</option><option value="some">Some</option><option value="many">Many</option></select></label>
    </div>
    <p class="planning-actions"><button class="button button-primary" type="submit">Estimate materials</button> <button class="button button-secondary" type="reset">Reset</button></p>
    <p data-packing-status role="status"></p>
  </form>
  <fieldset data-packing-results hidden>
    <legend>Adjust your shopping list</legend>
    <div class="planning-fields">
      ${Object.entries(materials).map(([key, label]) => `<label>${label}<input data-material="${key}" type="number" min="0" max="999" step="1" inputmode="numeric" required></label>`).join('')}
    </div>
    <p data-packing-total role="status"></p>
  </fieldset>`;
}

export function init(root) {
  const form = root.querySelector('[data-packing-form]');
  const results = root.querySelector('[data-packing-results]');
  const fields = Array.from(results.querySelectorAll('[data-material]'));
  const status = form.querySelector('[data-packing-status]');
  const total = results.querySelector('[data-packing-total]');
  rememberEstimate(form, 'packing', ['property', 'rooms', 'largeFurniture', 'kitchen', 'fragile']);

  function updateTotal() {
    const counts = fields.slice(0, 3).map((field) => field.valueAsNumber);
    total.textContent = counts.every((value) => validCount(value, 0, 999))
      ? `Total cartons: ${counts.reduce((sum, count) => sum + count, 0)}`
      : 'Enter a whole number from 0 to 999 for each carton size.';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = form.elements;
    const estimate = estimatePacking({
      property: values.property.value,
      rooms: values.rooms.valueAsNumber,
      largeFurniture: values.largeFurniture.valueAsNumber,
      kitchen: values.kitchen.value,
      fragile: values.fragile.value,
    });
    if (!estimate) {
      status.textContent = 'Check the property type and room and furniture counts.';
      return;
    }
    fields.forEach((field) => { field.value = estimate[field.dataset.material]; });
    results.hidden = false;
    status.textContent = 'Estimate ready. Adjust the shopping list below to suit your move.';
    updateTotal();
  });

  form.addEventListener('reset', () => {
    results.hidden = true;
    status.textContent = '';
    total.textContent = '';
  });
  results.addEventListener('change', updateTotal);
  form.addEventListener('input', () => {
    if (results.hidden) return;
    results.hidden = true;
    status.textContent = 'Inputs changed. Calculate a new estimate to update the shopping list.';
  });
  form.hidden = false;
}
