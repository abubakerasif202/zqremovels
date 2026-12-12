'use strict';

const { Buffer } = require('node:buffer');
const { createHash, timingSafeEqual } = require('node:crypto');

const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const OPERATOR = /^([a-z0-9-]{2,40}):([\da-f]{64})$/;
const FIELDS = [
  'name', 'phone', 'email', 'preferredContact', 'suburb', 'postcode', 'service', 'propertyType', 'propertySize',
  'bedrooms', 'levels', 'stairs', 'lift', 'parking', 'garage', 'volume', 'itemCount', 'items', 'sorting',
  'donation', 'cleaning', 'requiredDate', 'retain', 'notes', 'partnerRole',
];

const sha256 = value => createHash('sha256').update(value).digest();

/** "name:sha256hex,name:sha256hex". One malformed entry disables every operator. */
function parseOperators(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const entries = value.split(',').map(entry => entry.trim().match(OPERATOR));
  if (entries.some(match => !match)) return [];
  return entries.map(([, name, hash]) => ({ name, hash: Buffer.from(hash, 'hex') }));
}

function identify(operators, authorization) {
  const token = typeof authorization === 'string' ? authorization.match(/^Bearer (\S{32,200})$/)?.[1] : undefined;
  if (!token) return null;
  const presented = sha256(token);
  // Every entry is compared so timing does not depend on which operator matched.
  return operators.reduce((found, operator) => timingSafeEqual(presented, operator.hash) ? operator.name : found, null);
}

function readReference(body) {
  let value = body;
  if (Buffer.isBuffer(value)) value = value.toString('utf8');
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch { return null; }
  }
  const reference = value?.reference;
  return typeof reference === 'string' && UUID.test(reference) ? reference.toLowerCase() : null;
}

/**
 * Staff-only enquiry retrieval. Each operator holds their own token; only its
 * hash is configured, so removing an entry revokes that person alone. One
 * enquiry per request, by exact reference: there is no list or search.
 * Logs carry the operator, outcome and a reference hash, never enquiry data.
 */
function createHandler({ operators, lookup, log = entry => console.log(JSON.stringify(entry)) } = {}) {
  const allowed = parseOperators(operators);
  return async (req, res, readBody = () => req.body) => {
    const respond = (code, status, fields = {}) => {
      res.status(code);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.end(JSON.stringify({ status, ...fields }));
    };
    const operator = identify(allowed, req.headers?.authorization);
    if (!operator) {
      // Attempts with a wrong or revoked token stay visible in the audit log.
      if (req.headers?.authorization) log({ clearanceLookup: 'unauthorized' });
      return respond(401, 'unauthorized');
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return respond(405, 'method-not-allowed');
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) return respond(415, 'unsupported-media');
    let body;
    // Read only after verifying the operator, method and content type.
    try { body = await readBody(); } catch { return respond(400, 'invalid'); }
    const reference = readReference(body);
    if (!reference) return respond(400, 'invalid');
    const record = outcome => log({
      clearanceLookup: outcome, operator, referenceHash: sha256(reference).toString('hex').slice(0, 12),
    });
    if (typeof lookup !== 'function') {
      record('unavailable');
      return respond(503, 'unavailable');
    }
    try {
      const stored = await lookup(reference);
      if (!stored?.lead) {
        record('not-found');
        return respond(404, 'not-found');
      }
      const enquiry = {
        reference,
        notificationStatus: stored.status,
        receivedAt: Number.isFinite(stored.createdAt) ? new Date(stored.createdAt).toISOString() : undefined,
      };
      for (const field of FIELDS) {
        if (stored.lead[field] !== undefined) enquiry[field] = stored.lead[field];
      }
      record('found');
      return respond(200, 'found', { enquiry });
    } catch {
      record('unavailable');
      return respond(503, 'unavailable');
    }
  };
}

const disabled = createHandler();

// Like the worker, retrieval follows the delivery evidence rather than the
// public flags, so switching intake off keeps accepted enquiries readable.
async function productionHandler() {
  const operators = process.env.ZQ_CLEARANCE_OPERATORS;
  const { approvedClearanceRelease } = await import('../lib/clearance/activation.server.mjs');
  const { clearanceProviderSettings, createClearanceProvider } = await import('../lib/clearance/provider.server.mjs');
  const settings = clearanceProviderSettings(process.env);
  if (approvedClearanceRelease.durableAdmission !== true || !settings) return createHandler({ operators });
  const { lookup } = createClearanceProvider(settings);
  return createHandler({ operators, lookup });
}

let configuredHandler;
async function handleWithBodyReader(req, res, readBody) {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production') return disabled(req, res);
  // A failed start answers valid operators with "unavailable", and is retried next time.
  configuredHandler ??= productionHandler().catch(() => {
    configuredHandler = undefined;
    return createHandler({ operators: process.env.ZQ_CLEARANCE_OPERATORS });
  });
  return (await configuredHandler)(req, res, readBody);
}

module.exports = Object.assign((req, res) => handleWithBodyReader(req, res), { createHandler, handleWithBodyReader });
