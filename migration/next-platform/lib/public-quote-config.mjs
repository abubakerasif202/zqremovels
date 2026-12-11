import { mockQuoteEndpoint, nativeQuoteFields, web3formsEndpoint } from './public-quote-provider.mjs';

const syntheticPublicKey = '00000000-0000-4000-8000-000000000001';
const configuredKeys = Object.freeze({
  moving: 'ZQ_MOVING_WEB3FORMS_PUBLIC_KEY',
  clearance: 'ZQ_CLEARANCE_WEB3FORMS_PUBLIC_KEY',
});

/** Server-side activation decision. Preview and default local builds do not submit. */
export function publicQuoteConfig(service, env = process.env) {
  if (!Object.hasOwn(configuredKeys, service)) return null;
  if (!env.VERCEL && !env.VERCEL_ENV && env.ZQ_PUBLIC_QUOTE_MOCK === '1') {
    const fields = nativeQuoteFields(service, syntheticPublicKey, true);
    return fields ? { action: mockQuoteEndpoint, fields } : null;
  }
  if (env.VERCEL !== '1' || env.VERCEL_ENV !== 'production' || env.ZQ_PUBLIC_QUOTES !== '1') return null;
  const moving = nativeQuoteFields('moving', env[configuredKeys.moving]);
  const clearance = nativeQuoteFields('clearance', env[configuredKeys.clearance]);
  if (!moving || !clearance || moving.access_key === syntheticPublicKey || clearance.access_key === syntheticPublicKey
      || moving.access_key.toLowerCase() === clearance.access_key.toLowerCase()) return null;
  return { action: web3formsEndpoint, fields: service === 'moving' ? moving : clearance };
}
