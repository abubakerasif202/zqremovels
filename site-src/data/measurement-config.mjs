// Central measurement configuration, explicit template classification, runtime eligibility,
// and URL/PII sanitization for ZQ Removals Adelaide (Phase 3 verified GA4/GTM migration).
//
// Pure ES module with zero Node-only imports so both scripts/build-site.mjs and browser
// bundles (consent-manager.mjs, analytics.mjs, clearance-analytics.mjs, site.js) share
// one authoritative source of truth.

export const VERIFIED_GA4_MEASUREMENT_ID = 'G-887EXC1LVD';
export const VERIFIED_GTM_CONTAINER_ID = 'GTM-N5B9KRS4';

export const LEGACY_GA4_MEASUREMENT_ID = 'G-MNHNPP0087';
export const LEGACY_GTM_CONTAINER_ID = 'GTM-WJGKPXFL';

export const FORBIDDEN_GTM_IDS = new Set(['GTM-M63JKBG7']);

export const PRODUCTION_PROTOCOL = 'https:';
export const PRODUCTION_HOSTNAME = 'zqremovalsadelaide.com.au';

export const MEASUREMENT_MODES = Object.freeze([
  'legacy',
  'verified_v3',
  'isolated_test',
  'disabled',
]);

export const APPROVED_CTA_LOCATIONS = new Set(['header', 'body', 'form', 'footer']);

const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;
const GA4_ID_PATTERN = /^G-[A-Z0-9]+$/;
const SAFE_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const SAFE_UTM_VALUE_PATTERN = /^[a-z0-9._-]{1,64}$/i;
const SAFE_SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const UUID_V4_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_DIGIT_RUN_PATTERN = /(?:\+?61[\s-]?|0)4\d(?:[\s-]?\d){7}|\b\d{8,}\b/;

const FORBIDDEN_PAYLOAD_KEYS = new Set([
  'submission_id',
  'lead_id',
  'email',
  'replyto',
  'phone',
  'telephone',
  'name',
  'first_name',
  'last_name',
  'address',
  'street',
  'pickup_suburb',
  'dropoff_suburb',
  'suburb',
  'notes',
  'message',
  'retain',
  'photo',
  'photo_url',
  'inventory',
  'move_details',
  'access_notes',
  'partner_role',
  'password',
  'token',
  'secret',
  'access_key',
  'card',
  'payment',
]);

const CLEARANCE_ROUTE_ENTRIES = [
  ['property-clearance-adelaide/index.html', { pageRole: 'clearance_hub', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'house-clearance' }],
  ['deceased-estate-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'deceased-estate-clearance' }],
  ['downsizing-services-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'downsizing-clearance' }],
  ['aged-care-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'aged-care-clearance' }],
  ['furniture-disposal-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'furniture-disposal' }],
  ['white-goods-removal-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'white-goods-removal' }],
  ['garage-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'garage-clearance' }],
  ['storage-unit-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'storage-unit-clearance' }],
  ['rental-property-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'rental-property-clearance' }],
  ['commercial-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'commercial-clearance' }],
  ['rubbish-removal-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'rubbish-removal' }],
  ['pre-sale-property-clearance-adelaide/index.html', { pageRole: 'clearance_service', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'pre-sale-clearance' }],
  ['house-clearance-northern-suburbs-adelaide/index.html', { pageRole: 'clearance_region', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'house-clearance-north' }],
  ['house-clearance-southern-suburbs-adelaide/index.html', { pageRole: 'clearance_region', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'house-clearance-south' }],
  ['property-clearance-adelaide-hills/index.html', { pageRole: 'clearance_region', isServicePage: true, isPricingPage: false, isConfirmationPage: false, serviceName: 'house-clearance-hills' }],
  ['house-clearance-prices-adelaide/index.html', { pageRole: 'clearance_pricing', isServicePage: false, isPricingPage: true, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/how-house-clearance-works-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/house-clearance-checklist-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/what-happens-to-unwanted-furniture-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/what-can-and-cannot-be-cleared-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/organise-deceased-estate-clearance-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/prepare-property-for-sale-clearance-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/rental-end-of-lease-clearance-adelaide/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-guides/downsizing-checklist-adelaide-families/index.html', { pageRole: 'clearance_guide', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-restricted-items/index.html', { pageRole: 'clearance_info', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-partnerships/index.html', { pageRole: 'clearance_info', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['get-clearance-quote/index.html', { pageRole: 'clearance_form', isServicePage: false, isPricingPage: false, isConfirmationPage: false, serviceName: null }],
  ['clearance-thank-you/index.html', { pageRole: 'confirmation', isServicePage: false, isPricingPage: false, isConfirmationPage: true, serviceName: null }],
];

export const CLEARANCE_ROUTE_REGISTRY = new Map(CLEARANCE_ROUTE_ENTRIES);

export const CLEARANCE_ROUTE_PATHS = new Set(
  CLEARANCE_ROUTE_ENTRIES.map(([output]) => `/${output.replace(/index\.html$/, '')}`),
);

export const MOVING_PRICING_OUTPUTS = new Set([
  'removalists-adelaide-prices/index.html',
  'cheap-removalists-adelaide/index.html',
  'budget-removalists-adelaide/index.html',
  'fixed-price-removalists-adelaide/index.html',
]);

export const MOVING_SERVICE_REGISTRY = new Map([
  ['services/index.html', 'all-moving-services'],
  ['house-removals-adelaide/index.html', 'house-removals'],
  ['furniture-removalists-adelaide/index.html', 'furniture-removals'],
  ['office-removals-adelaide/index.html', 'office-removals'],
  ['apartment-removalists-adelaide/index.html', 'apartment-removals'],
  ['packing-services-adelaide/index.html', 'packing-services'],
  ['interstate-removals-adelaide/index.html', 'interstate-removals'],
  ['same-day-removalists-adelaide/index.html', 'same-day-removalists'],
  ['services/piano-movers-adelaide/index.html', 'piano-movers'],
  ['moving-company-adelaide/index.html', 'moving-company'],
  ['local-removalists-adelaide/index.html', 'local-removalists'],
  ['removalists-adelaide/index.html', 'removalists-adelaide'],
  ['adelaide-to-sydney-removalists/index.html', 'interstate-removals'],
  ['adelaide-to-melbourne-removalists/index.html', 'interstate-removals'],
  ['adelaide-to-brisbane-removals/index.html', 'interstate-removals'],
  ['adelaide-to-perth-removals/index.html', 'interstate-removals'],
  ['adelaide-to-canberra-removals/index.html', 'interstate-removals'],
  ['adelaide-to-western-sydney-removalists/index.html', 'interstate-removals'],
  ['adelaide-to-western-sydney-removals/index.html', 'interstate-removals'],
  ['adelaide-to-smithfield-nsw-removalists/index.html', 'interstate-removals'],
  ['adelaide-to-smithfield-nsw-removals/index.html', 'interstate-removals'],
  ['sydney-to-adelaide-removalists/index.html', 'interstate-removals'],
  ['melbourne-to-adelaide-removalists/index.html', 'interstate-removals'],
  ['brisbane-to-adelaide-removalists/index.html', 'interstate-removals'],
  ['perth-to-adelaide-removalists/index.html', 'interstate-removals'],
]);

const MOVING_CONFIRMATION_OUTPUTS = new Set([
  'thank-you/index.html',
  'thank-you.html',
]);

const MOVING_CONTACT_OUTPUTS = new Set([
  'contact-us/index.html',
  'book-consultation/index.html',
  'removalists-adelaide-quote/index.html',
  'adelaide-removalists-facebook-offer/index.html',
]);

const MOVING_HUB_OUTPUTS = new Set([
  'removalists-northern-adelaide/index.html',
  'removalists-southern-adelaide/index.html',
  'removalists-adelaide-cbd/index.html',
  'removalists-adelaide-hills/index.html',
  'adelaide-moving-guides/index.html',
]);

const EXCLUDED_OUTPUTS = new Set([
  '404.html',
  '404/index.html',
]);

export function normalizePageOutputKey(output = '') {
  return String(output || '').replace(/\\/g, '/').replace(/^\/+/, '');
}

export function normalizePathnameKey(pathname = '') {
  if (typeof pathname !== 'string' || !pathname) return '';
  let clean = pathname.split('#')[0].split('?')[0].trim();
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (clean !== '/' && !clean.endsWith('/') && !/\.[a-z0-9]+$/i.test(clean)) {
    clean = `${clean}/`;
  }
  return clean;
}

export function isClearancePathname(pathname = '') {
  return CLEARANCE_ROUTE_PATHS.has(normalizePathnameKey(pathname));
}

export function resolveMeasurementMode(env = {}) {
  const raw = typeof env?.ZQ_MEASUREMENT_MODE === 'string'
    ? env.ZQ_MEASUREMENT_MODE.trim()
    : '';
  if (raw) {
    return MEASUREMENT_MODES.includes(raw) ? raw : 'disabled';
  }
  // Protect live production from switching to the empty GTM-N5B9KRS4 container
  // before remote Workspace 2 triggers are configured, tested and published.
  if (env?.VERCEL === '1' && env?.VERCEL_ENV === 'production') {
    return 'legacy';
  }
  return 'verified_v3';
}

function unknownClassification() {
  return {
    pageType: 'unknown',
    serviceCategory: null,
    pageRole: 'excluded',
    serviceName: null,
    isPricingPage: false,
    isServicePage: false,
    isConfirmationPage: false,
  };
}

export function classifyPageTemplate(page) {
  if (!page || typeof page !== 'object') return unknownClassification();
  const layout = page.layout;
  const output = normalizePageOutputKey(page.output);
  if (!output || layout === 'redirect' || EXCLUDED_OUTPUTS.has(output)) {
    return unknownClassification();
  }

  if (layout === 'clearance') {
    const entry = CLEARANCE_ROUTE_REGISTRY.get(output);
    if (!entry) return unknownClassification();
    return {
      pageType: 'clearance',
      serviceCategory: 'property_clearance',
      ...entry,
    };
  }

  if (layout === 'standard' || layout === 'bare') {
    const isPricingPage = MOVING_PRICING_OUTPUTS.has(output);
    const serviceName = MOVING_SERVICE_REGISTRY.get(output) || null;
    const isServicePage = Boolean(serviceName);
    const isConfirmationPage = MOVING_CONFIRMATION_OUTPUTS.has(output);
    let pageRole = 'other';
    if (output === 'index.html') pageRole = 'home';
    else if (isConfirmationPage) pageRole = 'confirmation';
    else if (isPricingPage) pageRole = 'pricing';
    else if (isServicePage) pageRole = 'service';
    else if (MOVING_CONTACT_OUTPUTS.has(output)) pageRole = 'contact';
    else if (MOVING_HUB_OUTPUTS.has(output)) pageRole = 'hub';
    else if (output.startsWith('adelaide-moving-guides/')) pageRole = 'guide';
    else if (output.startsWith('removalists-')) pageRole = 'suburb';
    return {
      pageType: 'moving',
      serviceCategory: 'removals',
      pageRole,
      serviceName,
      isPricingPage,
      isServicePage,
      isConfirmationPage,
    };
  }

  return unknownClassification();
}

function isValidTestGtmId(id) {
  return typeof id === 'string'
    && GTM_ID_PATTERN.test(id)
    && !FORBIDDEN_GTM_IDS.has(id)
    && id !== VERIFIED_GTM_CONTAINER_ID
    && id !== LEGACY_GTM_CONTAINER_ID;
}

function isValidTestGa4Id(id) {
  return typeof id === 'string'
    && GA4_ID_PATTERN.test(id)
    && id !== VERIFIED_GA4_MEASUREMENT_ID
    && id !== LEGACY_GA4_MEASUREMENT_ID;
}

function parseAllowedHosts(raw) {
  const value = typeof raw === 'string' && raw.trim()
    ? raw
    : '127.0.0.1,localhost';
  return [...new Set(
    value
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean)
      .filter((host) => host !== PRODUCTION_HOSTNAME),
  )];
}

export function resolvePageMeasurementConfig(page, env = {}) {
  const mode = resolveMeasurementMode(env);
  const classification = classifyPageTemplate(page);

  const disabledBase = {
    mode: 'disabled',
    ...classification,
    gtmId: null,
    gaMeasurementId: null,
    metaPixelId: null,
    allowedProtocol: PRODUCTION_PROTOCOL,
    allowedHostnames: [],
    productionOnly: true,
    allowLoopbackHttp: false,
  };

  if (mode === 'disabled' || classification.pageType === 'unknown') {
    return Object.freeze(disabledBase);
  }

  if (mode === 'verified_v3') {
    if (classification.pageType === 'moving') {
      return Object.freeze({
        mode: 'verified_v3',
        ...classification,
        gtmId: VERIFIED_GTM_CONTAINER_ID,
        gaMeasurementId: null,
        metaPixelId: null,
        allowedProtocol: PRODUCTION_PROTOCOL,
        allowedHostnames: [PRODUCTION_HOSTNAME],
        productionOnly: true,
        allowLoopbackHttp: false,
      });
    }
    return Object.freeze({
      mode: 'verified_v3',
      ...classification,
      gtmId: null,
      gaMeasurementId: VERIFIED_GA4_MEASUREMENT_ID,
      metaPixelId: null,
      allowedProtocol: PRODUCTION_PROTOCOL,
      allowedHostnames: [PRODUCTION_HOSTNAME],
      productionOnly: true,
      allowLoopbackHttp: false,
    });
  }

  if (mode === 'isolated_test') {
    const testGtmId = (typeof env?.ZQ_TEST_GTM_ID === 'string' && env.ZQ_TEST_GTM_ID.trim())
      ? env.ZQ_TEST_GTM_ID.trim()
      : 'GTM-TEST0001';
    const testGa4Id = (typeof env?.ZQ_TEST_GA4_ID === 'string' && env.ZQ_TEST_GA4_ID.trim())
      ? env.ZQ_TEST_GA4_ID.trim()
      : 'G-TEST000001';
    const allowedHostnames = parseAllowedHosts(env?.ZQ_MEASUREMENT_ALLOWED_HOSTS);

    if (!isValidTestGtmId(testGtmId) || !isValidTestGa4Id(testGa4Id) || allowedHostnames.length === 0) {
      return Object.freeze(disabledBase);
    }

    return Object.freeze({
      mode: 'isolated_test',
      ...classification,
      gtmId: classification.pageType === 'moving' ? testGtmId : null,
      gaMeasurementId: classification.pageType === 'clearance' ? testGa4Id : null,
      metaPixelId: null,
      allowedProtocol: PRODUCTION_PROTOCOL,
      allowedHostnames,
      productionOnly: false,
      allowLoopbackHttp: true,
    });
  }

  // mode === 'legacy'
  if (classification.pageType === 'clearance') {
    // Legacy production kept clearance pages without tracking.
    return Object.freeze(disabledBase);
  }

  const rawGaId = env?.VITE_GA_MEASUREMENT_ID || env?.GA_MEASUREMENT_ID || '';
  const validLegacyGaId = typeof rawGaId === 'string' && GA4_ID_PATTERN.test(rawGaId) && rawGaId !== VERIFIED_GA4_MEASUREMENT_ID
    ? rawGaId
    : null;
  const rawMetaId = env?.VITE_META_PIXEL_ID || env?.META_PIXEL_ID || '';
  const validMetaId = typeof rawMetaId === 'string' && /^\d{6,20}$/.test(rawMetaId) ? rawMetaId : null;

  return Object.freeze({
    mode: 'legacy',
    ...classification,
    gtmId: LEGACY_GTM_CONTAINER_ID,
    gaMeasurementId: validLegacyGaId,
    metaPixelId: validMetaId,
    allowedProtocol: PRODUCTION_PROTOCOL,
    allowedHostnames: [],
    productionOnly: false,
    allowLoopbackHttp: true,
  });
}

export function isRuntimeMeasurementEligible(config, locationLike) {
  if (!config || typeof config !== 'object') return false;
  if (!locationLike || typeof locationLike !== 'object') return false;

  const { mode, pageType, serviceCategory, gtmId, gaMeasurementId, metaPixelId } = config;
  if (mode === 'disabled' || !MEASUREMENT_MODES.includes(mode)) return false;

  if (pageType === 'moving' && serviceCategory !== 'removals') return false;
  if (pageType === 'clearance' && serviceCategory !== 'property_clearance') return false;
  if (pageType !== 'moving' && pageType !== 'clearance') return false;

  const protocol = String(locationLike.protocol || '').toLowerCase();
  const hostname = String(locationLike.hostname || '').toLowerCase();

  if (mode === 'legacy') {
    if (pageType !== 'moving') return false;
    if (gtmId !== LEGACY_GTM_CONTAINER_ID) return false;
    if (FORBIDDEN_GTM_IDS.has(gtmId)) return false;
    return protocol === 'https:' || protocol === 'http:';
  }

  // Enforce strict single-destination exclusivity and no Ads/Meta/onboarding IDs.
  if (metaPixelId) return false;

  if (pageType === 'moving') {
    if (!gtmId || typeof gtmId !== 'string' || !GTM_ID_PATTERN.test(gtmId)) return false;
    if (FORBIDDEN_GTM_IDS.has(gtmId) || gtmId === LEGACY_GTM_CONTAINER_ID) return false;
    if (gaMeasurementId) return false;
    if (mode === 'verified_v3' && gtmId !== VERIFIED_GTM_CONTAINER_ID) return false;
    if (mode === 'isolated_test' && gtmId === VERIFIED_GTM_CONTAINER_ID) return false;
  } else {
    if (!gaMeasurementId || typeof gaMeasurementId !== 'string' || !GA4_ID_PATTERN.test(gaMeasurementId)) return false;
    if (gaMeasurementId === LEGACY_GA4_MEASUREMENT_ID) return false;
    if (gtmId) return false;
    if (mode === 'verified_v3' && gaMeasurementId !== VERIFIED_GA4_MEASUREMENT_ID) return false;
    if (mode === 'isolated_test' && gaMeasurementId === VERIFIED_GA4_MEASUREMENT_ID) return false;
  }

  if (mode === 'verified_v3') {
    return protocol === PRODUCTION_PROTOCOL && hostname === PRODUCTION_HOSTNAME;
  }

  // mode === 'isolated_test'
  const allowed = Array.isArray(config.allowedHostnames)
    ? config.allowedHostnames.map((h) => String(h).toLowerCase())
    : [];
  if (!allowed.includes(hostname) || hostname === PRODUCTION_HOSTNAME) return false;
  if (protocol === 'https:') return true;
  return Boolean(
    config.allowLoopbackHttp
    && protocol === 'http:'
    && (hostname === '127.0.0.1' || hostname === 'localhost'),
  );
}

export function sanitizeMeasurementUrl(
  rawUrl,
  fallbackOrigin = `https://${PRODUCTION_HOSTNAME}`,
  { stripAllQuery = false } = {},
) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '';
  try {
    const parsed = new URL(rawUrl, fallbackOrigin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    parsed.username = '';
    parsed.password = '';
    parsed.hash = '';
    const cleanPath = `${parsed.origin}${parsed.pathname}`;
    if (stripAllQuery) return cleanPath;
    const kept = new URLSearchParams();
    for (const key of SAFE_UTM_KEYS) {
      const allValues = parsed.searchParams.getAll(key);
      if (allValues.length === 0) continue;
      // Reject any key where any repeated occurrence carries sensitive or malformed data.
      const hasUnsafeOccurrence = allValues.some(
        (v) => !v || !SAFE_UTM_VALUE_PATTERN.test(v) || EMAIL_PATTERN.test(v) || PHONE_DIGIT_RUN_PATTERN.test(v) || UUID_V4_PATTERN.test(v),
      );
      if (hasUnsafeOccurrence) continue;
      kept.set(key, allValues[0]);
    }
    const qs = kept.toString();
    return `${cleanPath}${qs ? `?${qs}` : ''}`;
  } catch {
    return '';
  }
}

export function resolveSafeDocumentLocation(locationLike) {
  const sanitized = sanitizeMeasurementUrl(locationLike?.href || '');
  if (sanitized) return sanitized;
  // Never allow an empty or invalid sanitized value to cause GA4 to fall back to the raw document URL.
  const protocol = String(locationLike?.protocol || '').toLowerCase();
  const host = String(locationLike?.host || locationLike?.hostname || '').trim();
  const pathname = String(locationLike?.pathname || '/').split('#')[0].split('?')[0] || '/';
  if ((protocol === 'https:' || protocol === 'http:') && host) {
    return `${protocol}//${host}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
  }
  return `https://${PRODUCTION_HOSTNAME}/`;
}

export function sanitizeMeasurementReferrer(rawReferrer) {
  return sanitizeMeasurementUrl(rawReferrer, `https://${PRODUCTION_HOSTNAME}`, { stripAllQuery: true });
}

export function normalizeCtaLocation(rawOrElement) {
  if (typeof rawOrElement === 'string') {
    const clean = rawOrElement.trim().toLowerCase();
    if (APPROVED_CTA_LOCATIONS.has(clean)) return clean;
    if (clean === 'header' || clean === 'nav') return 'header';
    if (clean === 'footer' || clean === 'sticky_cta') return 'footer';
    if (clean === 'form' || clean === 'quote_form' || clean === 'clearance_quote') return 'form';
    return 'body';
  }
  if (rawOrElement && typeof rawOrElement.closest === 'function') {
    if (rawOrElement.closest('.site-header')) return 'header';
    if (rawOrElement.closest('form')) return 'form';
    if (rawOrElement.closest('footer') || rawOrElement.closest('#sticky-cta')) return 'footer';
  }
  return 'body';
}

export function containsSensitiveData(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') {
    if (EMAIL_PATTERN.test(value)) return true;
    if (UUID_V4_PATTERN.test(value)) return true;
    if (PHONE_DIGIT_RUN_PATTERN.test(value)) return true;
    return false;
  }
  if (Array.isArray(value)) {
    return value.some(containsSensitiveData);
  }
  if (typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (FORBIDDEN_PAYLOAD_KEYS.has(key.toLowerCase())) return true;
      if (containsSensitiveData(entry)) return true;
    }
  }
  return false;
}

export function isSafeEventSlug(value) {
  return typeof value === 'string' && SAFE_SLUG_PATTERN.test(value);
}
