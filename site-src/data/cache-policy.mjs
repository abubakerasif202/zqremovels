// Single source of truth for ZQ Removals Adelaide production browser cache policies
// and deterministic asset versioning (Phase 3C cache invalidation hardening).

export const ASSET_HASH_REGEX = /^[a-f0-9]{12}$/;
export const ASSET_HASH_VERCEL_QUERY_VALUE = '[a-f0-9]{12}';

export const VERSIONED_SCRIPT_ASSETS = Object.freeze([
  'consent-manager.mjs',
  'clearance-analytics.mjs',
  'clearance-quote.mjs',
  'analytics.mjs',
  'site.js',
  'site-navigation.mjs',
]);

export const PRIVACY_SENSITIVE_SCRIPTS = Object.freeze([
  'consent-manager.mjs',
  'clearance-analytics.mjs',
  'clearance-quote.mjs',
  'analytics.mjs',
]);

export const VERSIONED_STYLE_ASSETS = Object.freeze([
  'premium-site.min.css',
  'premium-home.min.css',
  'premium-contact.min.css',
  'premium-adelaide-hub.min.css',
  'premium-clearance.min.css',
]);

export const CONTENT_ADDRESSED_PREFIXES = Object.freeze([
  '/chunks/',
  '/planning/',
  '/fonts/',
  '/media/',
]);

export const MUTABLE_ENTRYPOINT_CACHE_CONTROL = 'no-cache, must-revalidate';
export const IMMUTABLE_ASSET_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const HTML_DOCUMENT_CACHE_CONTROL = 'public, max-age=0, must-revalidate';

const VERSIONED_BASENAMES = new Set([
  ...VERSIONED_SCRIPT_ASSETS,
  ...VERSIONED_STYLE_ASSETS,
]);

export function resolveProductionCacheControl(pathname, searchParams) {
  const cleanPath = String(pathname || '/');
  if (cleanPath === '/asset-manifest.json') {
    return MUTABLE_ENTRYPOINT_CACHE_CONTROL;
  }
  if (cleanPath.endsWith('.xml')) {
    return 'public, max-age=3600';
  }
  if (CONTENT_ADDRESSED_PREFIXES.some((prefix) => cleanPath.startsWith(prefix))) {
    return IMMUTABLE_ASSET_CACHE_CONTROL;
  }
  if (cleanPath === '/brand-logo.webp' || cleanPath === '/zq-removals-social-share.webp') {
    return IMMUTABLE_ASSET_CACHE_CONTROL;
  }
  if (/^\/brand-logo-\d+\.webp$/.test(cleanPath)) {
    return 'public, max-age=604800, stale-while-revalidate=86400';
  }
  const basename = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
  if (VERSIONED_BASENAMES.has(basename)) {
    const version = searchParams?.get?.('v') || '';
    return ASSET_HASH_REGEX.test(version)
      ? IMMUTABLE_ASSET_CACHE_CONTROL
      : MUTABLE_ENTRYPOINT_CACHE_CONTROL;
  }
  return HTML_DOCUMENT_CACHE_CONTROL;
}
