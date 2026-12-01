'use strict';

const { Buffer } = require('node:buffer');
const MAX_BYTES = 12_288;
const ADMISSION_TIMEOUT_MS = 5_000;
const PENDING_RETRY_SECONDS = 5;
const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const CHOICES = {
  service: ['full', 'partial', 'estate', 'downsizing', 'garage-shed', 'furniture', 'commercial', 'rental', 'other'],
  propertyType: ['house', 'unit', 'commercial', 'other', 'unsure'],
  bedrooms: ['studio', '1', '2', '3', '4', '5+', 'unsure', 'not-applicable'],
  propertySize: ['item-or-room', 'studio', '1-bedroom', '2-bedrooms', '3-bedrooms', '4-plus-bedrooms', 'garage-shed', 'unsure'],
  levels: ['1', '2', '3+', 'unsure'],
  stairs: ['yes', 'no', 'unsure'],
  lift: ['yes', 'no', 'unsure'],
  parking: ['onsite', 'street', 'restricted', 'unsure'],
  garage: ['yes', 'no', 'unsure'],
  volume: ['one-item', 'several-items', 'one-room', 'multi-room', 'whole-property', 'unsure'],
  itemCount: ['one', '2-5', '6-15', '16+', 'unsure'],
  sorting: ['yes', 'no', 'unsure'],
  donation: ['yes', 'no', 'discuss'],
  cleaning: ['discuss', 'no'],
  preferredContact: ['phone', 'email'],
  partnerRole: ['agent', 'estate-solicitor', 'executor', 'property-manager', 'retirement-village', 'aged-care', 'organiser', 'auction-house'],
};
const REQUIRED_CHOICES = new Set(['service', 'propertyType', 'preferredContact']);
const LAUNCH_SERVICES = new Set(['full', 'partial', 'estate', 'downsizing', 'garage-shed', 'furniture', 'other']);
const ITEM_TYPES = ['furniture', 'appliances', 'household', 'heavy', 'outdoor'];
const FIELDS = new Set([
  ...Object.keys(CHOICES), 'submissionId', 'consent', 'suburb', 'postcode', 'name',
  'email', 'phone', 'requiredDate', 'items', 'retain', 'notes',
]);

class RequestError extends Error {
  constructor(field, status = 400) {
    super('Invalid enquiry.');
    this.field = field;
    this.status = status;
  }
}

function invalid(field) {
  throw new RequestError(field);
}

function cleanText(value, key, limit, required = false) {
  if (value === undefined || value === '') {
    if (!required) return undefined;
    invalid(key);
  }
  if (typeof value !== 'string' || value.length > limit || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) invalid(key);
  const trimmed = value.trim();
  if (!trimmed && required) invalid(key);
  return trimmed || undefined;
}

function validate(value, requireCompact) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !FIELDS.has(key))) invalid('enquiry');
  if (typeof value.submissionId !== 'string' || !UUID.test(value.submissionId)) invalid('enquiry');
  if (value.consent !== true) invalid('consent');
  const compact = value.propertySize !== undefined;
  if (requireCompact && !compact) invalid('propertySize');
  if (compact && !LAUNCH_SERVICES.has(value.service)) invalid('service');
  const lead = { submissionId: value.submissionId.toLowerCase(), consent: true };
  for (const [key, values] of Object.entries(CHOICES)) {
    if (value[key] !== undefined || key === 'service' || (!compact && REQUIRED_CHOICES.has(key))) {
      if (!values.includes(value[key])) invalid(key);
      lead[key] = value[key];
    }
  }
  for (const [key, limit, required] of [
    ['suburb', 80, true], ['postcode', 4, !compact], ['name', 120, true],
    ['email', 254, compact || lead.preferredContact === 'email'], ['phone', 30, compact || lead.preferredContact === 'phone'],
    ['requiredDate', 10], ['retain', 400], ['notes', 800, compact],
  ]) {
    const field = cleanText(value[key], key, limit, required);
    if (field !== undefined) lead[key] = field;
  }
  if (!/^[\p{L}\p{M}\p{N} .’'-]+$/u.test(lead.suburb) || !/\p{L}/u.test(lead.suburb)) invalid('suburb');
  if (lead.postcode !== undefined && !/^\d{4}$/.test(lead.postcode)) invalid('postcode');
  if (/[\r\n\t]/.test(lead.name)) invalid('name');
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) invalid('email');
  if (lead.phone && (!/^\+?[\d ()-]+$/.test(lead.phone) || !/^\d{8,15}$/.test(lead.phone.replace(/\D/g, '')))) invalid('phone');
  if (lead.requiredDate && (!/^\d{4}-\d{2}-\d{2}$/.test(lead.requiredDate) ||
      !Number.isFinite(Date.parse(lead.requiredDate)) ||
      new Date(lead.requiredDate).toISOString().slice(0, 10) !== lead.requiredDate)) invalid('requiredDate');
  if (value.items !== undefined) {
    if (!Array.isArray(value.items) || value.items.length > ITEM_TYPES.length ||
        new Set(value.items).size !== value.items.length ||
        value.items.some(item => !ITEM_TYPES.includes(item))) invalid('items');
    lead.items = [...value.items].sort();
  }
  return lead;
}

async function readLead(req, requireCompact) {
  let body = req.body;
  if (body === undefined) {
    let bytes = 0;
    const chunks = [];
    for await (const chunk of req) {
      const buffer = Buffer.from(chunk);
      bytes += buffer.byteLength;
      if (bytes > MAX_BYTES) throw new RequestError('enquiry', 413);
      chunks.push(buffer);
    }
    body = Buffer.concat(chunks);
  }
  if (Buffer.isBuffer(body)) body = body.toString('utf8');
  const json = typeof body === 'string' ? body : JSON.stringify(body);
  if (!json) invalid('enquiry');
  if (Buffer.byteLength(json) > MAX_BYTES) throw new RequestError('enquiry', 413);
  return validate(JSON.parse(json), requireCompact);
}

async function admitWithinDeadline(admit, lead, timeoutMs) {
  const deadlineAtMs = Date.now() + timeoutMs;
  let timer;
  // The handler bounds its own wait; the store owns I/O timeouts. Aborting
  // adapter listeners here could throw outside the admission promise in Node.
  const deadline = new Promise(resolve => {
    timer = setTimeout(resolve, timeoutMs);
  });
  try {
    return await Promise.race([
      deadline,
      Promise.resolve().then(() => admit(lead, { deadlineAtMs })),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The approved adapter must atomically enforce quotas, claim submissionId with
 * its normalized payload, and persist the lead and notification outbox. The
 * claim must survive retries across instances; expired request deadlines do
 * not release it. Return duplicate only for a matching committed intent and
 * conflict for a reused ID with different data. The adapter must apply
 * provider timeouts using deadlineAtMs (Unix milliseconds) and settle
 * failures through the admission promise. Expiry does not prove rollback.
 * No default provider is inferred.
 */
function createHandler({ origin, admit, requireCompact = false, admissionTimeoutMs = ADMISSION_TIMEOUT_MS } = {}) {
  const timeoutMs = Number.isInteger(admissionTimeoutMs) && admissionTimeoutMs > 0
    ? Math.min(admissionTimeoutMs, ADMISSION_TIMEOUT_MS)
    : ADMISSION_TIMEOUT_MS;
  const ready = typeof origin === 'string' && typeof admit === 'function';
  return async (req, res) => {
    const respond = (code, status, fields = {}) => {
      res.status(code);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(JSON.stringify({ status, ...fields }));
    };
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return respond(405, 'method-not-allowed');
    }
    if (!ready) return respond(503, 'unavailable');
    if (req.method === 'GET') return respond(200, 'ready');
    if (req.headers?.origin !== origin || req.headers?.['sec-fetch-site'] === 'cross-site') {
      return respond(403, 'forbidden');
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) {
      return respond(415, 'unsupported-media');
    }
    if (Number(req.headers?.['content-length']) > MAX_BYTES) return respond(413, 'too-large');
    let lead;
    try {
      lead = await readLead(req, requireCompact);
    } catch (error) {
      const status = error instanceof RequestError ? error.status : 400;
      return respond(status, status === 413 ? 'too-large' : 'invalid', {
        field: error instanceof RequestError ? error.field : 'enquiry',
      });
    }
    const { submissionId } = lead;
    const pending = (retryAfter = PENDING_RETRY_SECONDS) => {
      res.setHeader('Retry-After', String(retryAfter));
      return respond(503, 'pending', { submissionId });
    };
    let outcome;
    try {
      const result = await admitWithinDeadline(admit, lead, timeoutMs);
      if (result?.submissionId === submissionId) {
        const { status, retryAfter } = result;
        outcome = {
          status,
          retryAfter: Number.isInteger(retryAfter) && retryAfter >= 1 && retryAfter <= 3_600
            ? retryAfter
            : undefined,
        };
      }
    } catch {
      // Provider errors may occur after a durable write; do not report rejection.
    }
    switch (outcome?.status) {
      case 'accepted': return respond(201, 'accepted', { submissionId });
      case 'duplicate': return respond(200, 'duplicate', { submissionId });
      case 'conflict': return respond(409, 'conflict');
      case 'limited':
        if (outcome.retryAfter !== undefined) res.setHeader('Retry-After', String(outcome.retryAfter));
        return respond(429, 'limited');
      case 'pending': return pending(outcome.retryAfter);
      default: return pending();
    }
  };
}

const disabled = createHandler();
let configuredHandler;
async function productionHandler() {
  const { clearanceBuildMode } = await import('../lib/clearance/activation.server.mjs');
  if (clearanceBuildMode(process.env) !== 'live') return disabled;
  const { clearanceProviderSettings, createClearanceProvider } = await import('../lib/clearance/provider.server.mjs');
  const settings = clearanceProviderSettings(process.env);
  if (!settings) return disabled;
  const { businessIdentity } = await import('../site-src/data/business.mjs');
  const { admit } = createClearanceProvider(settings);
  return createHandler({ origin: new URL(businessIdentity.siteUrl).origin, admit, requireCompact: true });
}

module.exports = Object.assign(async (req, res) => {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production') return disabled(req, res);
  configuredHandler ??= productionHandler().catch(() => disabled);
  return (await configuredHandler)(req, res);
}, { createHandler });
