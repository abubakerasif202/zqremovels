// The public form keys are intended for HTML delivery, not privileged API access.
// Real keys must be passed by the caller after release configuration checks.
export const web3formsEndpoint = 'https://api.web3forms.com/submit';
export const mockQuoteEndpoint = '/_zq-test/web3forms/';
const subjects = Object.freeze({
  moving: 'Quote request - ZQ Removals',
  clearance: 'Clearance assessment request - ZQ Removals',
});
const redirect = 'https://zqremovalsadelaide.com.au/thank-you/';
const publicKeyPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function nativeQuoteFields(service, accessKey, mock = false) {
  if (!Object.hasOwn(subjects, service) || typeof accessKey !== 'string' || !publicKeyPattern.test(accessKey)) {
    return null;
  }
  return Object.freeze({
    access_key: accessKey,
    enquiry_type: service,
    subject: subjects[service],
    from_name: 'ZQ Removals Website',
    redirect: mock ? '/thank-you/' : redirect,
  });
}

// Unlike the native POST, Web3Forms JSON submissions must not include the redirect.
// The caller navigates and emits consent-gated analytics only after 'accepted'.
export async function postPublicQuote(formData, {
  action = web3formsEndpoint, fetcher = fetch, signal = AbortSignal.timeout(50_000),
} = {}) {
  if (action !== web3formsEndpoint && action !== mockQuoteEndpoint) return 'unconfirmed';
  const fields = new Map();
  for (const [name, value] of formData) {
    if (name === 'redirect') continue;
    if (typeof value !== 'string') return 'unconfirmed';
    const values = fields.get(name) ?? [];
    values.push(value);
    fields.set(name, values);
  }
  const payload = Object.fromEntries(Array.from(fields, ([name, values]) => [
    name,
    values.length === 1 ? values[0] : values.join(', '),
  ]));
  try {
    const response = await fetcher(action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal,
      redirect: 'error',
    });
    const result = await response.json();
    if (response.ok && result?.success === true) return 'accepted';
    if ((!response.ok && response.status >= 400 && response.status < 500) || result?.success === false) return 'rejected';
    return 'unconfirmed';
  } catch {
    // Delivery might already have occurred if the response timed out or was lost.
    return 'unconfirmed';
  }
}
