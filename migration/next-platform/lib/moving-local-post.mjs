import { estimateLocalMove } from './moving-estimate.ts';

const origin = 'http://127.0.0.1:4616';
const maxBytes = 12_288;
export const movingIdPattern = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const choices = {
  scope: ['local', 'office', 'interstate'],
  package: ['small', 'large2', 'large3'],
  propertySize: ['item-or-room', 'studio', '1-bedroom', '2-bedrooms', '3-bedrooms', '4-plus-bedrooms', 'office', 'unsure'],
  access: ['ground', 'stairs', 'lift', 'mixed', 'unsure'],
};
const inputKeys = new Set(['submissionId', 'consent', 'minutes', 'pickup', 'destination',
  'movingDate', 'inventory', 'inventoryItem', 'name', 'email', 'phone', ...Object.keys(choices)]);

function validDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
}

export function validateMovingLead(value) {
  const invalid = (field) => ({ field });
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).some((key) => !inputKeys.has(key))) return invalid('enquiry');
  if (typeof value.submissionId !== 'string' || !movingIdPattern.test(value.submissionId)) return invalid('enquiry');
  if (value.consent !== 'yes' && value.consent !== true) return invalid('consent');
  const lead = { submissionId: value.submissionId.toLowerCase(), consent: true };
  for (const [key, allowed] of Object.entries(choices)) {
    if (!allowed.includes(value[key])) return invalid(key);
    lead[key] = value[key];
  }
  if (lead.scope !== 'local' && lead.package === 'small') return invalid('package');
  const minutes = typeof value.minutes === 'number' && Number.isInteger(value.minutes) ? String(value.minutes) : value.minutes;
  const estimate = estimateLocalMove(lead.package, minutes);
  if (!estimate) return invalid('minutes');
  lead.minutes = Number(minutes);
  for (const [key, max] of Object.entries({ pickup: 200, destination: 200, name: 120, email: 254, phone: 30, inventory: 1800, movingDate: 10 })) {
    const field = value[key];
    if ((key === 'inventory' || key === 'movingDate') && (field === undefined || field === '')) continue;
    if (key === 'inventory' && typeof field === 'string' && !field.trim()) continue;
    if (typeof field !== 'string' || !field.trim() || field.trim().length > max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(field) ||
      (key !== 'inventory' && /[\r\n\t]/u.test(field))) return invalid(key);
    lead[key] = field.trim();
  }
  if (value.inventoryItem !== undefined) {
    const allowed = ['boxes', 'beds', 'sofa', 'dining', 'appliances', 'fragile', 'outdoor'];
    if (!Array.isArray(value.inventoryItem) || value.inventoryItem.length > allowed.length ||
      new Set(value.inventoryItem).size !== value.inventoryItem.length ||
      value.inventoryItem.some((item) => !allowed.includes(item))) return invalid('inventoryItem');
    if (value.inventoryItem.length) lead.inventoryItem = [...value.inventoryItem].sort();
  }
  if (!/^[^\s@]+@(?:[a-z\d-]+\.)+test$/i.test(lead.email)) return invalid('email');
  lead.email = lead.email.toLowerCase();
  if (!/^\+?[\d ()-]+$/.test(lead.phone) || !/^\d{8,15}$/.test(lead.phone.replace(/\D/g, ''))) return invalid('phone');
  if (lead.movingDate && !validDate(lead.movingDate)) return invalid('movingDate');
  return { lead: { ...lead, estimate } };
}

async function bodyText(request) {
  if (Number(request.headers.get('content-length')) > maxBytes || !request.body) throw new Error('Invalid local request.');
  const reader = request.body.getReader();
  let bytes = 0;
  let text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new Error('Invalid local request.');
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function createMovingLocalPost(getAdapter) {
  return async (request) => {
    const json = request.headers.get('accept')?.split(',').some((type) => type.trim().split(';', 1)[0] === 'application/json');
    const reply = (code, status, submissionId, field) => {
      const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
      if (json) return Response.json({ status, ...(submissionId ? { submissionId } : {}), ...(field ? { field } : {}) }, { status: code, headers });
      const q = new URLSearchParams({ moveResult: ['forbidden', 'unsupported-media'].includes(status) ? 'invalid' : status });
      if (submissionId && ['accepted', 'duplicate', 'invalid', 'pending'].includes(status)) q.set('submissionId', submissionId);
      headers.set('Location', '/contact-us/?' + q);
      return new Response(null, { status: 303, headers });
    };
    if (![origin, 'http://localhost:4616'].includes(new URL(request.url).origin) ||
      request.headers.get('host') !== '127.0.0.1:4616' || request.headers.get('origin') !== origin ||
      request.headers.get('sec-fetch-site') === 'cross-site') return reply(403, 'forbidden');
    let adapter;
    try { adapter = getAdapter(); } catch { return reply(503, 'unavailable'); }
    if (!adapter) return reply(503, 'unavailable');
    const media = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (!['application/json', 'application/x-www-form-urlencoded'].includes(media)) return reply(415, 'unsupported-media');
    let incoming;
    try {
      const text = await bodyText(request);
      if (media === 'application/json') incoming = JSON.parse(text);
      else {
        incoming = Object.create(null);
        for (const [key, value] of new URLSearchParams(text)) {
          if (key === 'inventoryItem') {
            (incoming.inventoryItem ??= []).push(value);
            continue;
          }
          if (Object.hasOwn(incoming, key)) throw new Error('Duplicate field.');
          incoming[key] = value;
        }
      }
    } catch { return reply(400, 'invalid'); }
    const result = validateMovingLead(incoming);
    if (!result.lead) {
      const key = typeof incoming?.submissionId === 'string' && movingIdPattern.test(incoming.submissionId) ? incoming.submissionId.toLowerCase() : undefined;
      return reply(400, 'invalid', key, result.field);
    }
    const { lead } = result;
    let status;
    try { status = await adapter.admit(lead); } catch { return reply(503, 'pending', lead.submissionId); }
    if (!['accepted', 'duplicate', 'conflict'].includes(status)) return reply(503, 'pending', lead.submissionId);
    return reply({ accepted: 201, duplicate: 200, conflict: 409 }[status], status, lead.submissionId);
  };
}
