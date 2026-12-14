// These tools save only their bounded numeric/select inputs, not enquiry data.
export function rememberEstimate(form, tool, names) {
  const key = `zq-${tool}-inputs-v1`;
  const fields = names.map(name => form.elements.namedItem(name));
  try {
    const saved = JSON.parse(window.localStorage.getItem(key));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (const field of fields) {
        const value = saved[field.name];
        if (typeof value !== 'string' || value.length > 24) continue;
        const original = field.value;
        field.value = value;
        if (field.value !== value || (value && !field.validity.valid)) field.value = original;
      }
    }
  } catch {
    // Private browsing, restricted storage or a corrupt draft never blocks calculation.
  }
  form.addEventListener('input', () => {
    try {
      window.localStorage.setItem(key, JSON.stringify(Object.fromEntries(
        fields.filter(field => field.validity.valid).map(field => [field.name, field.value]),
      )));
    } catch { /* Remain usable for this visit. */ }
  });
  form.addEventListener('reset', () => {
    try { window.localStorage.removeItem(key); } catch { /* Nothing else to clear. */ }
  });
}
