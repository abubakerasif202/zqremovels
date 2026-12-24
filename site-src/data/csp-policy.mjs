// Single source of truth for the ZQ Removals Adelaide analytics-only production
// Content Security Policy (Phase 3B privacy & advertising-endpoint hardening).
// All header blocks in vercel.json MUST match PRODUCTION_CSP_HEADER identically.

export const FORBIDDEN_AD_ORIGINS = Object.freeze([
  'https://pagead2.googlesyndication.com',
  'https://www.googleadservices.com',
  'https://ad.doubleclick.net',
  'https://stats.g.doubleclick.net',
  'https://googleads.g.doubleclick.net',
  'https://connect.facebook.net',
]);

export const REQUIRED_ANALYTICS_ORIGINS = Object.freeze([
  'https://www.google-analytics.com',
  'https://analytics.google.com',
  'https://region1.google-analytics.com',
  'https://www.googletagmanager.com',
]);

export const REQUIRED_MAPS_ORIGINS = Object.freeze([
  'https://maps.googleapis.com',
  'https://maps.gstatic.com',
]);

export const REQUIRED_IMAGE_ORIGINS = Object.freeze([
  "'self'",
  'data:',
  ...REQUIRED_ANALYTICS_ORIGINS,
  ...REQUIRED_MAPS_ORIGINS,
  'https://*.ggpht.com',
  'https://*.googleusercontent.com',
]);

export const PRODUCTION_CSP_DIRECTIVES = Object.freeze({
  'default-src': ["'self'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'", 'https://api.web3forms.com'],
  'frame-ancestors': ["'self'"],
  'img-src': [...REQUIRED_IMAGE_ORIGINS],
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    'https://www.googletagmanager.com',
    'https://www.google-analytics.com',
    ...REQUIRED_MAPS_ORIGINS,
  ],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'connect-src': [
    "'self'",
    ...REQUIRED_ANALYTICS_ORIGINS,
    'https://api.web3forms.com',
    ...REQUIRED_MAPS_ORIGINS,
  ],
  'frame-src': ["'self'", 'https://www.google.com', 'https://www.google.com.au'],
  'object-src': ["'none'"],
  'upgrade-insecure-requests': [],
});

export const PRODUCTION_CSP_HEADER = Object.entries(PRODUCTION_CSP_DIRECTIVES)
  .map(([directive, values]) => (values.length ? `${directive} ${values.join(' ')}` : directive))
  .join('; ');
