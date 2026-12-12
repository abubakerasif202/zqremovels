const CONSENT_COOKIE = 'zq_consent_v1=';
const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

function hasAnalyticsConsent(header, timestamp) {
  if (typeof header !== 'string' || !Number.isFinite(timestamp)) return false;
  const entries = header.split(';').map(part => part.trim()).filter(part => part.startsWith(CONSENT_COOKIE));
  if (entries.length !== 1) return false;
  try {
    const choice = JSON.parse(decodeURIComponent(entries[0].slice(CONSENT_COOKIE.length)));
    return choice?.version === 1 && choice.analytics === true &&
      typeof choice.advertising === 'boolean' && Number.isFinite(choice.updatedAt) &&
      choice.updatedAt <= timestamp && timestamp - choice.updatedAt < CONSENT_MAX_AGE_MS;
  } catch {
    return false;
  }
}

// No browser tag or live network default. This adapter remains outside the site's asset list
// until a reviewed GA4-only destination and clearance consent controls exist.
export function createClearanceAcceptedTracker({ readCookie, now = Date.now, services, deliver }) {
  const allowed = new Set(services);
  const consented = () => hasAnalyticsConsent(readCookie(), now());

  return function beginAcceptedTracking(service) {
    if (!consented()) return undefined;

    let consumed = false;
    return function recordAcceptance() {
      if (consumed) return undefined;
      consumed = true;
      if (!consented()) return undefined;

      return deliver({
        name: 'clearance_enquiry_accepted',
        params: {
          form_name: 'clearance_quote',
          lead_type: 'property_clearance',
          lead_id: crypto.randomUUID(),
          ...(allowed.has(service) ? { service_category: service } : {}),
        },
      });
    };
  };
}
