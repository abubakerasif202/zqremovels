import { mockQuoteEndpoint, nativeQuoteFields, web3formsEndpoint } from './public-quote-provider.mjs';

const syntheticPublicKey = '00000000-0000-4000-8000-000000000001';

/** One Web3Forms form, with separate enquiry subjects for staff triage. */
export function publicQuoteConfig(service, env = process.env) {
  if (!env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_TARGET_ENV && env.ZQ_PUBLIC_QUOTE_MOCK === '1') {
    const fields = nativeQuoteFields(service, syntheticPublicKey, true);
    return fields ? { action: mockQuoteEndpoint, fields } : null;
  }
  if (env.VERCEL !== '1' || env.VERCEL_ENV !== 'production' || env.ZQ_PUBLIC_QUOTES !== '1'
      || (env.VERCEL_TARGET_ENV && env.VERCEL_TARGET_ENV !== 'production')) return null;
  const fields = nativeQuoteFields(service, env.ZQ_WEB3FORMS_PUBLIC_KEY);
  if (!fields || fields.access_key === syntheticPublicKey) return null;
  return { action: web3formsEndpoint, fields };
}
