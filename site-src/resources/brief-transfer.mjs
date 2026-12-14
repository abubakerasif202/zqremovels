export const CLEARANCE_NOTES_LIMIT = 800;
export const OFFICE_BRIEF_LIMIT = 680;
const TRANSFER_LIMITS = { clearance: CLEARANCE_NOTES_LIMIT, office: OFFICE_BRIEF_LIMIT };
const transferKey = planner => `zq-${planner}-planner-brief-v1`;
const draftKey = planner => `zq-${planner}-planner-fields-v1`;

export function compactText(value, limit) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit).trim() : '';
}

export function wholeCount(value) {
  if (typeof value === 'string' && !/^\d{1,4}$/.test(value.trim())) return null;
  const count = Number(value);
  return (typeof value === 'number' || typeof value === 'string') &&
    Number.isInteger(count) && count > 0 && count <= 1000 ? count : null;
}

export function dateOnly(value) {
  if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : '';
}

// Append only when both the brief and previous text can remain intact.
export function addBriefToNotes(current, brief, limit) {
  if (!brief || current.includes(brief)) return current;
  const next = current.trim() ? current + '\n\n' + brief : brief;
  return next.length <= limit ? next : null;
}

export function readBrowserStorage(name) {
  try { return window[name]; } catch { return undefined; }
}

export function stageBrief(storage, planner, brief) {
  try {
    if (!Object.hasOwn(TRANSFER_LIMITS, planner) || typeof brief !== 'string' ||
        !brief.trim() || brief.length > TRANSFER_LIMITS[planner]) return false;
    const key = transferKey(planner);
    storage.setItem(key, brief);
    return storage.getItem(key) === brief;
  } catch {
    return false;
  }
}

export function pendingBrief(storage, planner) {
  try {
    if (!Object.hasOwn(TRANSFER_LIMITS, planner)) return '';
    const value = storage.getItem(transferKey(planner));
    return typeof value === 'string' && value.length <= TRANSFER_LIMITS[planner] ? value.trim() : '';
  } catch {
    return '';
  }
}

export function consumeBrief(storage, planner, current, limit = Infinity) {
  const brief = pendingBrief(storage, planner);
  if (!brief) return { status: 'none', value: current };
  const next = addBriefToNotes(current, brief, limit);
  if (next === null) return { status: 'full', value: current };
  try { storage.removeItem(transferKey(planner)); } catch {}
  return { status: 'added', value: next };
}

export function readPlannerDraft(storage, planner) {
  try {
    const value = JSON.parse(storage.getItem(draftKey(planner)));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function printSummary(title, brief) {
  const section = document.createElement('section');
  section.className = 'planning-print-summary';
  const heading = document.createElement('h1');
  const body = document.createElement('p');
  heading.textContent = title;
  body.textContent = brief;
  section.append(heading, body);
  const cleanup = () => {
    document.body.classList.remove('planning-printing');
    section.remove();
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  document.body.append(section);
  document.body.classList.add('planning-printing');
  try {
    window.print();
  } catch {
    window.removeEventListener('afterprint', cleanup);
    cleanup();
    return false;
  }
  return true;
}

export function initBriefForm(root, build, planner) {
  const form = root.querySelector('[data-planning-form]');
  if (!form) return null;
  const summary = form.querySelector('[data-planning-brief]');
  const status = form.querySelector('[data-planning-status]');
  const storage = readBrowserStorage('localStorage');
  const data = readPlannerDraft(storage, planner);
  for (const control of form.elements) {
    if (!control.name || !Object.hasOwn(data, control.name)) continue;
    const value = data[control.name];
    if (control.type === 'checkbox') control.checked = value === 'on';
    else if (typeof value === 'string') {
      const previous = control.value;
      control.value = control.maxLength >= 0 ? value.slice(0, control.maxLength) : value.slice(0, 120);
      if (!control.validity.valid) control.value = previous;
    }
  }
  function getBrief() {
    if (!form.reportValidity()) return '';
    const brief = build(Object.fromEntries(new FormData(form)));
    summary.value = brief;
    status.textContent = brief ? 'Your planning summary is ready to review.' : 'Add at least one planning detail.';
    if (brief) summary.focus();
    return brief;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    getBrief();
  });
  form.addEventListener('input', () => {
    summary.value = '';
    status.textContent = '';
    try { storage.setItem(draftKey(planner), JSON.stringify(Object.fromEntries(new FormData(form)))); } catch {}
  });
  form.addEventListener('reset', () => {
    try { storage.removeItem(draftKey(planner)); } catch {}
    if (Object.hasOwn(TRANSFER_LIMITS, planner)) {
      try { readBrowserStorage('sessionStorage').removeItem(transferKey(planner)); } catch {}
    }
    status.textContent = 'Planner cleared.';
  });
  // Copies to the visitor's own clipboard only; nothing is sent or stored.
  form.querySelector('[data-copy-brief]').addEventListener('click', async () => {
    const brief = getBrief();
    if (!brief) return;
    try {
      await navigator.clipboard.writeText(brief);
      status.textContent = 'Summary copied.';
    } catch {
      summary.select();
      status.textContent = 'Copying is unavailable. Select the summary and copy it.';
    }
  });
  form.querySelector('[data-print-brief]').addEventListener('click', () => {
    const brief = getBrief();
    if (brief && !printSummary(root.querySelector('h2').textContent, brief)) {
      status.textContent = 'Printing is unavailable. You can still copy your summary.';
    }
  });
  form.hidden = false;
  return { form, getBrief, status };
}

export function formActions(transferLabel = '') {
  return `<div class="planning-actions">
    <button class="button button-primary" type="submit">Build summary</button>
    ${transferLabel ? `<button class="button button-secondary" data-send-brief type="button">${transferLabel}</button>` : ''}
    <button class="button button-secondary" data-copy-brief type="button">Copy summary</button>
    <button class="button button-secondary" data-print-brief type="button">Print summary</button>
    <button class="button button-secondary" type="reset">Reset planner</button>
  </div>
  <label>Your planning summary<textarea data-planning-brief rows="5" readonly></textarea></label>
  <p data-planning-status role="status"></p>`;
}
