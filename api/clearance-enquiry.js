'use strict';

const { createHandler } = require('../lib/clearance/intake-handler.cjs');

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
