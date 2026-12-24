import {
  containsSensitiveData,
  isRuntimeMeasurementEligible,
  isSafeEventSlug,
  normalizeCtaLocation,
} from './site-src/data/measurement-config.mjs';

const ANALYTICS_GUARD_KEY = '__zqAnalyticsV2';
const ROUTE_TRACKER_KEY = '__zqRouteTrackerV2';
const ATTRIBUTION_STORAGE_KEY = 'zq_attribution_v7';
const ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
];
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function safeWindow() {
  return typeof window === 'undefined' ? null : window;
}

function getMeasurementConfig() {
  const win = safeWindow();
  if (win?.__zqMeasurementConfig && typeof win.__zqMeasurementConfig === 'object') {
    return win.__zqMeasurementConfig;
  }
  if (win?.__analyticsConfig && typeof win.__analyticsConfig === 'object') {
    return {
      mode: 'legacy',
      pageType: 'moving',
      serviceCategory: 'removals',
      gtmId: win.__analyticsConfig.gtmId || null,
      gaMeasurementId: win.__analyticsConfig.gaMeasurementId || null,
      metaPixelId: win.__analyticsConfig.metaPixelId || null,
      isPricingPage: false,
      isServicePage: false,
      serviceName: null,
    };
  }
  return {
    mode: 'disabled',
    pageType: 'unknown',
    serviceCategory: null,
    gtmId: null,
    gaMeasurementId: null,
    metaPixelId: null,
    isPricingPage: false,
    isServicePage: false,
    serviceName: null,
  };
}

function isLegacyMode(config = getMeasurementConfig()) {
  return config.mode === 'legacy';
}

function isVerifiedOrTestMode(config = getMeasurementConfig()) {
  return config.mode === 'verified_v3' || config.mode === 'isolated_test';
}

function getConfig() {
  const win = safeWindow();
  return win?.__analyticsConfig || {};
}

function currentConsent() {
  const win = safeWindow();
  let state = {
    ad_storage: 'denied',
    analytics_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  };
  for (const entry of win?.dataLayer || []) {
    if (entry?.[0] !== 'consent' || !['default', 'update'].includes(entry[1]) || !entry[2]) continue;
    state = { ...state, ...entry[2] };
  }
  return state;
}

function analyticsAllowed() {
  const win = safeWindow();
  if (!win || win.__zqAnalyticsRevoked) return false;
  return currentConsent().analytics_storage === 'granted';
}

function advertisingAllowed() {
  if (!isLegacyMode()) return false;
  return currentConsent().ad_storage === 'granted';
}

function optionalTrackingAllowed() {
  return analyticsAllowed() || advertisingAllowed();
}

function canEmitVerifiedMovingEvent() {
  const win = safeWindow();
  if (!win) return false;
  const config = getMeasurementConfig();
  if (!isVerifiedOrTestMode(config)) return false;
  if (config.pageType !== 'moving' || config.serviceCategory !== 'removals') return false;
  if (!isRuntimeMeasurementEligible(config, win.location)) return false;
  if (!analyticsAllowed() || win.__zqAnalyticsRevoked) return false;
  if (!win.__zqAnalyticsReadyPushed) return false;
  return Array.isArray(win.dataLayer);
}

function resetVerifiedMovingOptionalKeys(win) {
  win.dataLayer.push({
    lead_type: undefined,
    form_name: undefined,
    cta_location: undefined,
    service_name: undefined,
  });
}

function pushVerifiedMovingEvent(eventName, optionalFields = {}) {
  const win = safeWindow();
  if (!win || !canEmitVerifiedMovingEvent()) return false;

  const cleanOptional = {};
  if (optionalFields.lead_type && isSafeEventSlug(optionalFields.lead_type)) {
    cleanOptional.lead_type = optionalFields.lead_type;
  }
  if (optionalFields.form_name && isSafeEventSlug(optionalFields.form_name)) {
    cleanOptional.form_name = optionalFields.form_name;
  }
  if (optionalFields.cta_location) {
    cleanOptional.cta_location = normalizeCtaLocation(optionalFields.cta_location);
  }
  if (optionalFields.service_name && isSafeEventSlug(optionalFields.service_name)) {
    cleanOptional.service_name = optionalFields.service_name;
  }

  const payload = {
    event: eventName,
    analytics_allowed: true,
    page_type: 'moving',
    service_category: 'removals',
    ...cleanOptional,
  };

  if (containsSensitiveData(payload)) return false;

  try {
    resetVerifiedMovingOptionalKeys(win);
    win.dataLayer.push(payload);
    return true;
  } catch {
    return false;
  }
}

function sendGaEvent(eventName, params) {
  if (!analyticsAllowed()) return;
  const win = safeWindow();
  if (typeof win?.gtag !== 'function') return;
  try {
    win.gtag('event', eventName, params);
  } catch {}
}

function sendGtmEvent(eventName, params) {
  if (!optionalTrackingAllowed()) return;
  const win = safeWindow();
  if (!Array.isArray(win?.dataLayer)) return;
  try {
    win.dataLayer.push({ event: eventName, ...params });
  } catch {}
}

function sendMetaTrack(eventName, params) {
  if (!advertisingAllowed()) return;
  const win = safeWindow();
  if (typeof win?.fbq !== 'function') return;
  try {
    win.fbq('track', eventName, params);
  } catch {}
}

function sendMetaCustom(eventName, params) {
  if (!advertisingAllowed()) return;
  const win = safeWindow();
  if (typeof win?.fbq !== 'function') return;
  try {
    win.fbq('trackCustom', eventName, params);
  } catch {}
}

function dispatchEvent(eventName, params = {}) {
  if (!optionalTrackingAllowed()) return;
  if (getConfig().gtmId) sendGtmEvent(eventName, params);
  else sendGaEvent(eventName, params);
}

function attributionStorageAllowed() {
  if (!isLegacyMode()) return false;
  const consent = currentConsent();
  return consent.ad_storage === 'granted' && consent.analytics_storage === 'granted';
}

function getAttribution() {
  const win = safeWindow();
  if (!win || !attributionStorageAllowed()) return {};
  try {
    const raw = win.sessionStorage?.getItem(ATTRIBUTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function withAttribution(params = {}) {
  // Attribution remains in the enquiry payload; arbitrary query values can contain PII.
  return { ...params };
}

export function captureAttribution() {
  const win = safeWindow();
  if (!win) return {};
  if (!attributionStorageAllowed()) {
    try { win.sessionStorage?.removeItem(ATTRIBUTION_STORAGE_KEY); } catch {}
    return {};
  }

  const params = new URLSearchParams(win.location.search || '');
  const captured = {};
  ATTRIBUTION_KEYS.forEach((key) => {
    const value = params.get(key);
    if (value) {
      captured[key] = value;
    }
  });

  if (Object.keys(captured).length === 0) {
    return getAttribution();
  }

  const next = {
    ...getAttribution(),
    ...captured,
    landing_page: `${win.location.pathname}${win.location.search}`,
    captured_at: new Date().toISOString(),
  };

  try {
    win.sessionStorage?.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
  } catch {}

  return next;
}

export function getStoredAttribution() {
  return getAttribution();
}

export function initGA4() {
  const win = safeWindow();
  if (!win || !isLegacyMode()) return false;
  const config = getConfig();
  return Boolean(analyticsAllowed() && config.gaMeasurementId && typeof win.gtag === 'function');
}

export function initGTM() {
  const win = safeWindow();
  if (!win) return false;
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    return Boolean(isRuntimeMeasurementEligible(config, win.location) && config.pageType === 'moving' && config.gtmId);
  }
  if (!isLegacyMode(config)) return false;
  if (!Array.isArray(win.dataLayer)) {
    win.dataLayer = [];
  }
  return Boolean(getConfig().gtmId);
}

export function initMetaPixel() {
  const win = safeWindow();
  if (!win || !isLegacyMode()) return false;
  const config = getConfig();
  return Boolean(advertisingAllowed() && config.metaPixelId && typeof win.fbq === 'function');
}

export function trackPageView(path = '') {
  const win = safeWindow();
  if (!win) return;
  // In verified_v3 and isolated_test, the single initial page_view is produced by the
  // GTM Google tag configuration on zq_analytics_ready (no duplicate manual page_view).
  if (!isLegacyMode()) return;
  const pagePath = path || `${win.location.pathname}${win.location.search}`;
  if (!getConfig().gtmId) sendGaEvent('page_view', { page_path: pagePath.split('?')[0] });
  sendGtmEvent('page_view', { page_path: pagePath.split('?')[0], category: 'engagement', label: 'page_view' });
  sendMetaTrack('PageView', { page_path: pagePath });
}

function emitEligiblePageViews() {
  const win = safeWindow();
  if (!win || !canEmitVerifiedMovingEvent()) return;
  const config = getMeasurementConfig();
  if (config.isPricingPage && !win.__zqPricingViewSent) {
    if (pushVerifiedMovingEvent('pricing_view')) {
      win.__zqPricingViewSent = true;
    }
  }
  if (config.isServicePage && config.serviceName && !win.__zqServiceViewSent) {
    if (pushVerifiedMovingEvent('service_view', { service_name: config.serviceName })) {
      win.__zqServiceViewSent = true;
    }
  }
}

// Legacy-only direct gtag helper. Never used in verified_v3 / isolated_test.
function sendContactToGa(eventName, params) {
  if (!isLegacyMode()) return;
  const measurementId = getConfig().gaMeasurementId;
  if (!measurementId || !analyticsAllowed()) return;
  safeWindow()?.__loadGtag?.();
  sendGaEvent(eventName, { ...params, send_to: measurementId });
}

export function trackCallClick(location = '') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    pushVerifiedMovingEvent('phone_click', { cta_location: location });
    return;
  }
  if (!isLegacyMode(config)) return;
  const payload = {
    contact_method: 'phone',
    link_location: location,
    page_path: safeWindow()?.location.pathname || '/',
  };
  sendGtmEvent('phone_click', payload);
  sendContactToGa('phone_click', payload);
}

export function trackWhatsAppClick(location = '') {
  const config = getMeasurementConfig();
  // No verified WhatsApp control exists in production; do not emit whatsapp_click in verified_v3.
  if (!isLegacyMode(config)) return;
  sendGtmEvent('whatsapp_click', {
    contact_method: 'whatsapp',
    link_location: location,
    page_path: safeWindow()?.location.pathname || '/',
  });
}

export function trackQuoteClick(location = '') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    pushVerifiedMovingEvent('quote_cta_click', {
      cta_location: location,
      ...(config.serviceName ? { service_name: config.serviceName } : {}),
    });
    return;
  }
  if (!isLegacyMode(config)) return;
  const payload = withAttribution({ category: 'conversion', label: 'quote_button', location });
  dispatchEvent('quote_click', payload);
  dispatchEvent('quote_cta_click', payload);
}

export function trackClearanceCtaClick(location = '') {
  const config = getMeasurementConfig();
  if (!isVerifiedOrTestMode(config)) return;
  pushVerifiedMovingEvent('clearance_cta_click', { cta_location: location });
}

export function trackMovingQuoteError() {
  const config = getMeasurementConfig();
  if (!isVerifiedOrTestMode(config)) return;
  pushVerifiedMovingEvent('moving_quote_error', {
    form_name: 'quote_form',
    cta_location: 'form',
  });
}

export function trackQuoteDiagnostic(eventName, reason = '') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    if (eventName === 'zq_quote_submission_error' || eventName === 'zq_quote_validation_error') {
      trackMovingQuoteError();
    }
    return;
  }
  if (!isLegacyMode(config)) return;
  if (![
    'zq_quote_form_view',
    'zq_quote_form_start',
    'zq_quote_validation_error',
    'zq_quote_submission_error',
    'zq_quote_estimate_transfer',
    'zq_quote_inventory_attached',
  ].includes(eventName)) return;
  sendGtmEvent(eventName, { form_name: 'quote_form', ...(reason ? { reason } : {}) });
}

// Reports which field the browser rejected, by field name only in legacy mode,
// or as the approved PII-free moving_quote_error event in verified_v3/isolated_test.
export function trackQuoteValidationError(fieldName = '') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    trackMovingQuoteError();
    return;
  }
  if (!isLegacyMode(config)) return;
  const field = typeof fieldName === 'string' && /^[a-z][a-z0-9_]{0,39}$/i.test(fieldName)
    ? fieldName.toLowerCase()
    : 'unknown';
  trackQuoteDiagnostic('zq_quote_validation_error', field);
}

const MOVING_QUOTE_FORM_NAMES = new Set(['quote_form', 'quote-form', 'facebook_offer_quote', 'google_ads_quote']);

export function trackFormStart(formName = 'quote_form') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    if (!MOVING_QUOTE_FORM_NAMES.has(formName)) return;
    pushVerifiedMovingEvent('moving_quote_start', {
      form_name: 'quote_form',
      cta_location: 'form',
    });
    return;
  }
  if (!isLegacyMode(config)) return;
  const payload = withAttribution({ category: 'lead', label: 'quote_form', form_name: formName });
  trackQuoteDiagnostic('zq_quote_form_start');
  dispatchEvent('quote_form_start', payload);
  dispatchEvent('form_start', payload);
}

// A submit attempt is engagement only. Only the accepted-response handler calls success.
export function trackFormSubmit(formName = 'quote_form') {
  if (!isLegacyMode()) return;
  dispatchEvent('quote_form_submit', { form_name: formName });
}

export function conversionHoldRequired() {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    const win = safeWindow();
    return Boolean(canEmitVerifiedMovingEvent() && !win?.__zqGtmLoadFailed);
  }
  if (!isLegacyMode(config)) return false;
  return optionalTrackingAllowed();
}

export function trackFormSuccess(formName = 'quote_form', leadId = '', onQueued) {
  const win = safeWindow();
  if (!win || !UUID_V4.test(leadId)) return false;
  const normalizedLeadId = leadId.toLowerCase();
  const seen = win.__zqAcceptedLeads ||= new Set();
  const key = `zq_accepted_lead:${normalizedLeadId}`;
  if (seen.has(normalizedLeadId)) return false;
  try {
    if (win.sessionStorage?.getItem(key)) return false;
  } catch {}
  seen.add(normalizedLeadId);
  try {
    win.sessionStorage?.setItem(key, '1');
  } catch {}

  const config = getMeasurementConfig();

  if (isVerifiedOrTestMode(config)) {
    if (!MOVING_QUOTE_FORM_NAMES.has(formName)) return false;
    if (!canEmitVerifiedMovingEvent()) {
      if (typeof onQueued === 'function') onQueued();
      return false;
    }
    const payload = {
      event: 'generate_lead',
      analytics_allowed: true,
      page_type: 'moving',
      lead_type: 'moving',
      form_name: 'quote_form',
      service_category: 'removals',
    };
    if (containsSensitiveData(payload)) return false;
    try {
      resetVerifiedMovingOptionalKeys(win);
      win.dataLayer.push(payload);
      if (typeof onQueued === 'function') onQueued();
      return true;
    } catch {
      return false;
    }
  }

  if (!isLegacyMode(config)) {
    if (typeof onQueued === 'function') onQueued();
    return false;
  }

  if (!optionalTrackingAllowed()) {
    if (typeof onQueued === 'function') onQueued();
    return true;
  }

  win.dataLayer ||= [];
  // Legacy mode rollback contract (pre-Phase-3 GTM container GTM-WJGKPXFL).
  win.__zqQuoteSubmittedSent = true;
  sendGtmEvent('zq_quote_submitted', {
    form_name: 'quote_form',
    submission_status: 'accepted',
    submission_id: normalizedLeadId,
    lead_id: normalizedLeadId,
    source_form: formName,
    eventCallback: clearAcceptedQuoteKeys,
  });
  sendGtmEvent('generate_lead', {
    lead_type: 'removal_quote',
    form_name: formName,
    lead_id: normalizedLeadId,
    submission_status: 'accepted',
    submission_id: normalizedLeadId,
    eventCallback: () => {
      clearAcceptedQuoteKeys();
      if (onQueued) onQueued();
    },
    ...(onQueued ? { eventTimeout: 1500 } : {}),
  });
  return true;
}

function clearAcceptedQuoteKeys() {
  const win = safeWindow();
  if (!Array.isArray(win?.dataLayer)) return;
  try {
    win.dataLayer.push({
      form_name: undefined,
      submission_status: undefined,
      submission_id: undefined,
      lead_id: undefined,
      source_form: undefined,
      lead_type: undefined,
    });
  } catch {}
}

export function trackEmailClick(location = '') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    pushVerifiedMovingEvent('email_click', { cta_location: location });
    return;
  }
  if (!isLegacyMode(config)) return;
  const payload = withAttribution({ category: 'conversion', label: 'email_click', location });
  dispatchEvent('email_click', payload);
  if (getConfig().gtmId) sendContactToGa('email_click', payload);
  sendMetaTrack('Contact', payload);
}

export function trackServiceCTA(serviceName = '') {
  if (!isLegacyMode()) return;
  const payload = withAttribution({ category: 'conversion', label: 'service_page_cta', service_name: serviceName });
  dispatchEvent('service_cta_click', payload);
  sendMetaCustom('service_cta_click', payload);
}

export function trackSuburbCTA(suburbName = '') {
  if (!isLegacyMode()) return;
  const payload = withAttribution({ category: 'conversion', label: 'suburb_page_cta', suburb_name: suburbName });
  dispatchEvent('suburb_cta_click', payload);
  sendMetaCustom('suburb_cta_click', payload);
}

export function trackPricePageCTA(pagePath = '') {
  if (!isLegacyMode()) return;
  const payload = withAttribution({ category: 'conversion', label: 'price_page_cta', page_path: pagePath });
  dispatchEvent('price_page_cta_click', payload);
  sendMetaCustom('price_page_cta_click', payload);
}

export function trackAdLanding(channel = '') {
  if (!isLegacyMode()) return;
  const eventName = channel === 'facebook' ? 'facebook_ad_landing' : 'google_ad_landing';
  const payload = withAttribution({ category: 'landing_page', label: eventName, channel });
  dispatchEvent(eventName, payload);
  sendMetaCustom(eventName, payload);
}

export function trackMobileMenuOpen() {
  if (!isLegacyMode()) return;
  const payload = { category: 'engagement', label: 'mobile_nav' };
  dispatchEvent('mobile_menu_open', payload);
  sendMetaCustom('mobile_menu_open', payload);
}

export function trackStickyCtaClick(location = 'sticky_cta') {
  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    trackQuoteClick('footer');
    return;
  }
  if (!isLegacyMode(config)) return;
  const payload = withAttribution({ category: 'conversion', label: 'sticky_cta_click', location });
  dispatchEvent('sticky_cta_click', payload);
  sendMetaCustom('sticky_cta_click', payload);
}

export function trackOutboundClick(url) {
  if (!isLegacyMode()) return;
  if (!url) return;
  let safeUrl;
  try {
    const parsed = new URL(url);
    safeUrl = `${parsed.origin}${parsed.pathname}`;
  } catch {
    return;
  }
  const payload = { category: 'engagement', label: 'outbound_link', url: safeUrl };
  dispatchEvent('outbound_click', payload);
  sendMetaCustom('outbound_click', payload);
}

function initRouteTracking() {
  const win = safeWindow();
  if (!win || !isLegacyMode() || win[ROUTE_TRACKER_KEY]) return;
  win[ROUTE_TRACKER_KEY] = true;

  const handleRoute = () => {
    trackPageView(`${win.location.pathname}${win.location.search}`);
  };

  const originalPush = win.history?.pushState;
  const originalReplace = win.history?.replaceState;
  if (typeof originalPush === 'function') {
    win.history.pushState = function patchedPushState(...args) {
      const result = originalPush.apply(this, args);
      handleRoute();
      return result;
    };
  }
  if (typeof originalReplace === 'function') {
    win.history.replaceState = function patchedReplaceState(...args) {
      const result = originalReplace.apply(this, args);
      handleRoute();
      return result;
    };
  }

  win.addEventListener('popstate', handleRoute);
  win.addEventListener('hashchange', handleRoute);
}

export function initAnalytics() {
  const win = safeWindow();
  if (!win || win[ANALYTICS_GUARD_KEY]) return;
  win[ANALYTICS_GUARD_KEY] = true;

  const config = getMeasurementConfig();
  if (isVerifiedOrTestMode(config)) {
    win.addEventListener('zq:analytics-ready', emitEligiblePageViews);
    emitEligiblePageViews();
    return;
  }

  if (!isLegacyMode(config)) return;

  initGTM();
  initGA4();
  initMetaPixel();
  const attribution = captureAttribution();
  if (attribution.fbclid) {
    trackAdLanding('facebook');
  }
  if (attribution.gclid) {
    trackAdLanding('google');
  }
  initRouteTracking();
  trackPageView(`${win.location.pathname}${win.location.search}`);
}
