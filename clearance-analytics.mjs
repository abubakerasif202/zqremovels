const CONSENT_COOKIE = 'zq_consent_v1=';
const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
const GA4_ID_PATTERN = /^G-[A-Z0-9]+$/;
const ALLOWED_PARAM_KEYS = new Set(['form_name', 'lead_type', 'lead_id', 'service_category']);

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

// Isolated contract: no browser tag or live network default. Remains outside the site's
// production asset list until clearance consent controls and GA4 destination evidence are approved.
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

// GA4-only delivery adapter: sends directly to the GA4 measurement ID via gtag,
// never pushing to dataLayer/GTM, Meta Pixel, or any Google Ads conversion action.
export function createGa4OnlyClearanceDeliverer({ gtag, measurementId }) {
  if (typeof gtag !== 'function' || typeof measurementId !== 'string' || !GA4_ID_PATTERN.test(measurementId)) {
    throw new Error('Valid gtag function and GA4 measurement ID (G-...) are required.');
  }

  return function deliverToGa4(event) {
    if (!event || event.name !== 'clearance_enquiry_accepted' || typeof event.params !== 'object' || event.params === null) {
      throw new Error('Unsupported clearance event payload.');
    }
    const cleanParams = {};
    for (const [key, value] of Object.entries(event.params)) {
      if (!ALLOWED_PARAM_KEYS.has(key)) continue;
      if (typeof value === 'string' && value.length > 0 && value.length <= 64) {
        cleanParams[key] = value;
      }
    }
    return gtag('event', 'clearance_enquiry_accepted', {
      ...cleanParams,
      send_to: measurementId,
    });
  };
}
