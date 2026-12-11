export const movingInventoryItems = [
  ['boxes', 'Boxes'],
  ['beds', 'Beds and mattresses'],
  ['sofa', 'Sofas and armchairs'],
  ['dining', 'Dining tables and chairs'],
  ['appliances', 'Whitegoods and appliances'],
  ['fragile', 'Fragile or awkward items'],
  ['outdoor', 'Outdoor furniture'],
] as const;

export function movingInventorySelection(value: string | string[] | undefined) {
  const values = new Set(Array.isArray(value) ? value : value ? [value] : []);
  return movingInventoryItems.filter(([key]) => values.has(key)).map(([key]) => key);
}

export function getMovingQuoteHref(packageKey: string, minutes: string, inventory: readonly string[]) {
  const params = new URLSearchParams({ package: packageKey, minutes });
  for (const item of movingInventorySelection([...inventory])) params.append('inventoryItem', item);
  return '/contact-us/?' + params.toString() + '#quote-form';
}
