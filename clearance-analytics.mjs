import {
  containsSensitiveData,
  isClearancePathname,
  isRuntimeMeasurementEligible,
  isSafeEventSlug,
  normalizeCtaLocation,
} from './site-src/data/measurement-config.mjs';

const CONSENT_COOKIE = 'zq_consent_v1=';
const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
const GA4_ID_PATTERN = /^G-[A-Z0-9]+$/;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_PARAM_KEYS = new Set(['lead_type', 'service_category']);
const CLEARANCE_ACCEPTED_GUARD = '__zqClearanceAcceptedIds';

function hasAnalyticsConsent(header, timestamp) {
  if (typeof header !== 'string' || !Number.isFinite(timestamp)) return false;
  const entries = header.split(';').map(part => part.trim()).filter(part => part.startsWith(CONSENT_COOKIE));
  if (entries.length !== 1) return false;
  try {
    const choice = JSON.parse(decodeURIComponent(entries[0].slice(CONSENT_COOKIE.length)));
    return choice?.version === 1
      && choice.analytics === true
      && typeof choice.advertising === 'boolean'
      && Number.isFinite(choice.updatedAt)
      && choice.updatedAt <= timestamp
      && timestamp - choice.updatedAt < CONSENT_MAX_AGE_MS;
  } catch {
    return false;
  }
}

// Phase 3 verified contract: direct GA4-only clearance acceptance tracker.
// Uses internal deduplication only; never transmits lead_id, submission_id, form values or PII.
export function createClearanceAcceptedTracker({ readCookie, now = Date.now, deliver, isRevoked = () => false }) {
  const consented = () => !isRevoked() && hasAnalyticsConsent(readCookie(), now());

  return function beginAcceptedTracking() {
    if (!consented()) return undefined;

    let consumed = false;
    return function recordAcceptance() {
      if (consumed) return undefined;
      consumed = true;
      if (!consented()) return undefined;

      return deliver({
        name: 'clearance_enquiry_accepted',
        params: {
          lead_type: 'clearance',
          service_category: 'property_clearance',
        },
      });
    };
  };
}

// GA4-only delivery adapter: sends directly to the approved GA4 measurement ID via gtag,
// never pushing GTM custom events, never touching Meta Pixel, and never emitting Ads conversions.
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
      if (typeof value === 'string' && isSafeEventSlug(value)) {
        cleanParams[key] = value;
      }
    }
    if (containsSensitiveData(cleanParams)) {
      throw new Error('Sensitive data rejected from clearance analytics payload.');
    }
    return gtag('event', 'clearance_enquiry_accepted', {
      send_to: measurementId,
      lead_type: cleanParams.lead_type || 'clearance',
      service_category: cleanParams.service_category || 'property_clearance',
    });
  };
}

function getClearanceMeasurementConfig() {
  const win = typeof window === 'undefined' ? null : window;
  const cfg = win?.__zqMeasurementConfig;
  if (!cfg || typeof cfg !== 'object') return null;
  if (cfg.mode !== 'verified_v3' && cfg.mode !== 'isolated_test') return null;
  if (cfg.pageType !== 'clearance' || cfg.serviceCategory !== 'property_clearance') return null;
  return cfg;
}

function canSendClearanceGa4() {
  const win = typeof window === 'undefined' ? null : window;
  if (!win || win.__zqAnalyticsRevoked || !win.__zqAnalyticsReadyPushed) return false;
  const config = getClearanceMeasurementConfig();
  if (!config || !isRuntimeMeasurementEligible(config, win.location)) return false;
  if (!hasAnalyticsConsent(document.cookie, Date.now())) return false;
  return typeof win.gtag === 'function' && Boolean(config.gaMeasurementId);
}

function sendClearanceEvent(eventName, extraParams = {}) {
  if (!canSendClearanceGa4()) return false;
  const config = getClearanceMeasurementConfig();
  const payload = {
    send_to: config.gaMeasurementId,
    page_type: 'clearance',
    service_category: 'property_clearance',
    ...extraParams,
  };
  if (containsSensitiveData(payload)) return false;
  try {
    window.gtag('event', eventName, payload);
    return true;
  } catch {
    return false;
  }
}

function emitClearancePageViews() {
  const config = getClearanceMeasurementConfig();
  if (!config || !canSendClearanceGa4()) return;
  if (config.isPricingPage && !window.__zqPricingViewSent) {
    if (sendClearanceEvent('pricing_view')) {
      window.__zqPricingViewSent = true;
    }
  }
  if (config.isServicePage && config.serviceName && isSafeEventSlug(config.serviceName) && !window.__zqServiceViewSent) {
    if (sendClearanceEvent('service_view', { service_name: config.serviceName })) {
      window.__zqServiceViewSent = true;
    }
  }
}

function recordAcceptedClearanceOperation(operationId) {
  if (!canSendClearanceGa4()) return false;
  const config = getClearanceMeasurementConfig();
  const normalizedId = typeof operationId === 'string' && UUID_V4.test(operationId)
    ? operationId.toLowerCase()
    : '';
  const seen = (window[CLEARANCE_ACCEPTED_GUARD] ||= new Set());
  if (normalizedId) {
    if (seen.has(normalizedId)) return false;
    const key = `zq_clearance_accepted:${normalizedId}`;
    try {
      if (window.sessionStorage?.getItem(key)) return false;
    } catch {}
    seen.add(normalizedId);
    try {
      window.sessionStorage?.setItem(key, '1');
    } catch {}
  }

  const deliver = createGa4OnlyClearanceDeliverer({
    gtag: window.gtag,
    measurementId: config.gaMeasurementId,
  });
  const begin = createClearanceAcceptedTracker({
    readCookie: () => document.cookie,
    now: Date.now,
    deliver,
    isRevoked: () => Boolean(window.__zqAnalyticsRevoked),
  });
  const record = begin();
  if (!record) return false;
  record();
  return true;
}

export function initClearanceAnalytics() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__zqClearanceAnalyticsInit) return;
  const config = getClearanceMeasurementConfig();
  if (!config) return;
  window.__zqClearanceAnalyticsInit = true;

  window.addEventListener('zq:analytics-ready', emitClearancePageViews);
  emitClearancePageViews();

  document.addEventListener('click', (event) => {
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    const ctaLocation = normalizeCtaLocation(anchor);

    if (/^tel:(?:\+?61|0)433[\s-]*819[\s-]*989$/i.test(href.replace(/[() ]/g, ''))) {
      sendClearanceEvent('phone_click', { cta_location: ctaLocation });
      return;
    }

    if (href.startsWith('mailto:')) {
      sendClearanceEvent('email_click', { cta_location: ctaLocation });
      return;
    }

    try {
      const parsed = new URL(href, window.location.origin);
      if (parsed.origin === window.location.origin && isClearancePathname(parsed.pathname)) {
        if (parsed.pathname === '/get-clearance-quote/' || parsed.pathname === '/get-clearance-quote') {
          sendClearanceEvent('clearance_cta_click', {
            cta_location: ctaLocation,
            ...(config.serviceName && isSafeEventSlug(config.serviceName) ? { service_name: config.serviceName } : {}),
          });
        }
      }
    } catch {}
  });

  let quoteStartSent = false;
  document.addEventListener('zq:clearance-quote-start', () => {
    if (quoteStartSent) return;
    if (!canSendClearanceGa4()) return;
    quoteStartSent = true;
    sendClearanceEvent('clearance_quote_start', {
      form_name: 'clearance_quote',
      cta_location: 'form',
    });
  });

  document.addEventListener('zq:clearance-quote-error', () => {
    sendClearanceEvent('clearance_quote_error', {
      form_name: 'clearance_quote',
      cta_location: 'form',
    });
  });

  document.addEventListener('zq:clearance-quote-accepted', (event) => {
    recordAcceptedClearanceOperation(event?.detail?.operationId);
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  initClearanceAnalytics();
}
