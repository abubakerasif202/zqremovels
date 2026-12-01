'use strict';

const { Buffer } = require('node:buffer');
const { createHash, timingSafeEqual } = require('node:crypto');
const MIN_SECRET_LENGTH = 16;

const digest = value => createHash('sha256').update(Buffer.from(value)).digest();

/**
 * Scheduled worker endpoint. Vercel Cron sends CRON_SECRET as a bearer token.
 * Without that secret every request is refused. Responses carry a status only.
 */
function createHandler({ secret, run } = {}) {
  const expected = typeof secret === 'string' && secret.length >= MIN_SECRET_LENGTH
    ? digest('Bearer ' + secret)
    : null;
  return async (req, res) => {
    const respond = (code, status) => {
      res.status(code);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(JSON.stringify({ status }));
    };
    const authorization = req.headers?.authorization;
    if (!expected || typeof authorization !== 'string' || !timingSafeEqual(digest(authorization), expected)) {
      return respond(401, 'unauthorized');
    }
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return respond(405, 'method-not-allowed');
    }
    if (typeof run !== 'function') return respond(503, 'inactive');
    try {
      const { status } = await run();
      return respond(status === 'failed' ? 500 : 200, status);
    } catch {
      return respond(500, 'failed');
    }
  };
}

const disabled = createHandler();

// The worker follows the reviewed delivery evidence, not the public page flags,
// so switching intake off still delivers enquiries that were already accepted.
async function productionHandler(secret) {
  const { approvedClearanceRelease } = await import('../lib/clearance/activation.server.mjs');
  const { clearanceProviderSettings, createClearanceProvider } = await import('../lib/clearance/provider.server.mjs');
  const { durableAdmission, customerMail, staffMail } = approvedClearanceRelease;
  const settings = clearanceProviderSettings(process.env);
  if (![durableAdmission, customerMail, staffMail].every(proof => proof === true) || !settings) {
    return createHandler({ secret });
  }
  const { runOutbox } = await import('../lib/clearance/outbox.server.mjs');
  const provider = createClearanceProvider(settings);
  return createHandler({
    secret,
    async run() {
      const result = await runOutbox({ provider, heartbeatUrl: (process.env.ZQ_CLEARANCE_HEARTBEAT_URL || '').trim() });
      const { reviewReferences, ...counts } = result.counts || {};
      console.log(JSON.stringify({ clearanceOutbox: result.status, heartbeat: result.heartbeat, ...counts }));
      return result;
    },
  });
}

let configuredHandler;
module.exports = Object.assign(async (req, res) => {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production') return disabled(req, res);
  configuredHandler ??= productionHandler(process.env.CRON_SECRET).catch(() => disabled);
  return (await configuredHandler)(req, res);
}, { createHandler });
