import {
  VERIFIED_GA4_MEASUREMENT_ID,
  isRuntimeMeasurementEligible,
  resolveSafeDocumentLocation,
  sanitizeMeasurementReferrer,
} from './site-src/data/measurement-config.mjs';

const COOKIE_NAME = 'zq_consent_v1';
const ATTRIBUTION_STORAGE_KEY = 'zq_attribution_v7';
const MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
const MAX_AGE_MS = MAX_AGE_SECONDS * 1000;
const GOOGLE_CONSENT_KEYS = ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization'];

function getMeasurementConfig() {
  const cfg = window.__zqMeasurementConfig;
  if (cfg && typeof cfg === 'object') return cfg;
  if (window.__analyticsConfig && typeof window.__analyticsConfig === 'object') {
    return {
      mode: 'legacy',
      pageType: 'moving',
      serviceCategory: 'removals',
      gtmId: window.__analyticsConfig.gtmId || null,
      gaMeasurementId: window.__analyticsConfig.gaMeasurementId || null,
      metaPixelId: window.__analyticsConfig.metaPixelId || null,
    };
  }
  return { mode: 'disabled', pageType: 'unknown', serviceCategory: null };
}

function isLegacyMode(config = getMeasurementConfig()) {
  return config.mode === 'legacy';
}

function readChoice() {
  try {
    const entries = document.cookie
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.startsWith(`${COOKIE_NAME}=`));
    if (entries.length !== 1) return null;
    const parsed = JSON.parse(decodeURIComponent(entries[0].slice(COOKIE_NAME.length + 1)));
    if (
      parsed?.version !== 1
      || !Number.isFinite(parsed.updatedAt)
      || Date.now() - parsed.updatedAt < 0
      || Date.now() - parsed.updatedAt >= MAX_AGE_MS
      || typeof parsed.analytics !== 'boolean'
      || typeof parsed.advertising !== 'boolean'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function consentUpdate(choice, mode = getMeasurementConfig().mode) {
  const legacy = mode === 'legacy';
  const analyticsGranted = Boolean(choice?.analytics);
  const advertisingGranted = legacy && Boolean(choice?.advertising);
  return {
    analytics_storage: analyticsGranted ? 'granted' : 'denied',
    ad_storage: advertisingGranted ? 'granted' : 'denied',
    ad_user_data: advertisingGranted ? 'granted' : 'denied',
    ad_personalization: advertisingGranted ? 'granted' : 'denied',
  };
}

// Google Analytics and Ads cookies may be set on the registrable domain, so expire each candidate domain.
function removeRevokedCookies(choice, mode = getMeasurementConfig().mode) {
  const revoked = [];
  if (!choice.analytics) revoked.push(/^_ga($|_)/, /^_gid$/, /^_gat/);
  if (mode !== 'legacy' || !choice.advertising) revoked.push(/^_gcl_/);
  if (!revoked.length) return;
  const labels = window.location.hostname.split('.');
  const domains = ['', ...labels.slice(0, -1).map((_, index) => `; Domain=.${labels.slice(index).join('.')}`)];
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim();
    if (!revoked.some((pattern) => pattern.test(name))) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Path=/; Max-Age=0${domain}`;
    }
  }
}

function pushConsentUpdate(updates) {
  for (const key of GOOGLE_CONSENT_KEYS) {
    if (!(key in updates)) throw new Error(`Missing consent state for ${key}`);
  }
  window.dataLayer = window.dataLayer || [];
  // Google tags only honour a consent command pushed as an arguments object, as gtag() does.
  window.dataLayer.push((function () { return arguments; })('consent', 'update', updates));
}

function hasScriptMatching(matcher) {
  return Array.from(document.scripts).some((script) => {
    try {
      const url = new URL(script.src, window.location.href);
      return matcher(url);
    } catch {
      return false;
    }
  });
}

function hasDirtyEnquiryForm() {
  const forms = document.querySelectorAll('form[data-quote-form="quote"], form[data-clearance-enquiry]');
  for (const form of forms) {
    if (form.dataset.zqDirty === 'true') return true;
  }
  return false;
}

function purgeQueuedOptionalEvents() {
  if (!Array.isArray(window.dataLayer)) return;
  const optionalEvents = new Set([
    'zq_analytics_ready',
    'generate_lead',
    'phone_click',
    'email_click',
    'quote_cta_click',
    'moving_quote_start',
    'moving_quote_error',
    'pricing_view',
    'service_view',
    'clearance_cta_click',
    'zq_quote_submitted',
    'whatsapp_click',
    'quote_click',
    'quote_form_start',
    'form_start',
    'quote_form_submit',
    'service_cta_click',
    'suburb_cta_click',
    'price_page_cta_click',
    'sticky_cta_click',
    'outbound_click',
    'mobile_menu_open',
    'google_ad_landing',
    'facebook_ad_landing',
    'zq_quote_form_view',
    'zq_quote_form_start',
    'zq_quote_validation_error',
    'zq_quote_submission_error',
    'zq_quote_estimate_transfer',
    'zq_quote_inventory_attached',
  ]);
  for (let i = window.dataLayer.length - 1; i >= 0; i -= 1) {
    const entry = window.dataLayer[i];
    if (entry && typeof entry === 'object' && !Array.isArray(entry) && typeof entry.event === 'string' && optionalEvents.has(entry.event)) {
      // Remove only unsent optional custom events when Google scripts never loaded or failed.
      if (!window.google_tag_manager && !window.__zqGtagLoaded) {
        window.dataLayer.splice(i, 1);
      }
    }
  }
}

function activateWithdrawalKillSwitch(config, choice) {
  window.__zqAnalyticsRevoked = true;
  window.__zqAnalyticsReadyPushed = false;
  window.__zqPricingViewSent = false;
  window.__zqServiceViewSent = false;
  window[`ga-disable-${VERIFIED_GA4_MEASUREMENT_ID}`] = true;
  if (config.gaMeasurementId) {
    window[`ga-disable-${config.gaMeasurementId}`] = true;
  }
  purgeQueuedOptionalEvents();
  if (config.pageType === 'moving' && Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      analytics_allowed: false,
      lead_type: undefined,
      form_name: undefined,
      cta_location: undefined,
      service_name: undefined,
    });
  }
  removeRevokedCookies(choice, config.mode);
  try {
    window.sessionStorage?.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {}
}

function clearDisableFlags(config) {
  window.__zqAnalyticsRevoked = false;
  window[`ga-disable-${VERIFIED_GA4_MEASUREMENT_ID}`] = false;
  if (config.gaMeasurementId) {
    window[`ga-disable-${config.gaMeasurementId}`] = false;
  }
}

function loadLegacyTags(choice, config) {
  const mayLoadGoogle = choice.analytics || choice.advertising;
  if (mayLoadGoogle && config.gtmId && !window.__zqGtmLoaded) {
    window.__zqGtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.gtmId)}`;
    document.head.appendChild(script);
    if (choice.analytics && config.gaMeasurementId) {
      window.setTimeout(() => window.__loadGtag?.(), 3500);
    }
  } else if (choice.analytics && config.gaMeasurementId) {
    window.__loadGtag?.();
  }

  if (choice.advertising && config.metaPixelId && !window.__zqMetaPixelLoaded) {
    window.__zqMetaPixelLoaded = true;
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', config.metaPixelId);
    window.fbq('track', 'PageView');
  }
}

function loadVerifiedMovingGtm(config) {
  if (window.__zqGtmLoaded) {
    // Re-grant after dirty-form withdrawal without re-injecting gtm.js or re-emitting zq_analytics_ready.
    window.__zqAnalyticsReadyPushed = true;
    window.dispatchEvent(new CustomEvent('zq:analytics-ready', { detail: { pageType: 'moving' } }));
    return;
  }
  const gtmId = config.gtmId;
  const alreadyPresent = hasScriptMatching(
    (url) => url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js' && url.searchParams.get('id') === gtmId,
  );
  window.__zqGtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  const safeLocation = resolveSafeDocumentLocation(window.location);
  const safeReferrer = sanitizeMeasurementReferrer(document.referrer);
  window.gtag('set', {
    page_location: safeLocation || '',
    page_referrer: safeReferrer || '',
  });

  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  if (!alreadyPresent) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    script.onerror = () => {
      window.__zqGtmLoadFailed = true;
    };
    document.head.appendChild(script);
  }

  window.__zqAnalyticsReadyPushed = true;
  if (!window.__zqReadyEventEmittedOnce) {
    window.__zqReadyEventEmittedOnce = true;
    window.dataLayer.push({
      event: 'zq_analytics_ready',
      analytics_allowed: true,
      page_type: 'moving',
      service_category: 'removals',
    });
  }
  window.dispatchEvent(new CustomEvent('zq:analytics-ready', { detail: { pageType: 'moving' } }));
}

function loadVerifiedClearanceGa4(config) {
  if (window.__zqGtagLoaded) {
    // Re-grant after dirty-form withdrawal without re-injecting gtag/js or sending another page_view.
    window.__zqAnalyticsReadyPushed = true;
    window.dispatchEvent(new CustomEvent('zq:analytics-ready', { detail: { pageType: 'clearance' } }));
    return;
  }
  const gaId = config.gaMeasurementId;
  const alreadyPresent = hasScriptMatching(
    (url) => url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js' && url.searchParams.get('id') === gaId,
  );
  window.__zqGtagLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  const safeLocation = resolveSafeDocumentLocation(window.location);
  const safeReferrer = sanitizeMeasurementReferrer(document.referrer);
  // Establish sanitized global page context BEFORE gtag('js') and BEFORE loading gtag/js
  // so automatic GA4 events and subsequent events never inherit raw document URLs.
  window.gtag('set', {
    page_location: safeLocation || '',
    page_referrer: safeReferrer || '',
  });
  window.gtag('js', new Date());
  window.gtag('config', gaId, {
    page_location: safeLocation || '',
    page_referrer: safeReferrer || '',
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true,
  });

  if (!alreadyPresent) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    script.onerror = () => {
      window.__zqGtagLoadFailed = true;
    };
    document.head.appendChild(script);
  }

  window.__zqAnalyticsReadyPushed = true;
  window.__zqReadyEventEmittedOnce = true;
  window.dispatchEvent(new CustomEvent('zq:analytics-ready', { detail: { pageType: 'clearance' } }));
}

function loadOptionalTags(choice, config = getMeasurementConfig()) {
  if (!choice) return;
  if (config.mode === 'disabled') return;

  if (config.mode === 'legacy') {
    if (choice.analytics || choice.advertising) {
      loadLegacyTags(choice, config);
    }
    return;
  }

  // Verified v3 and isolated test modes require affirmative analytics consent
  // and strict hostname/protocol/template/destination eligibility.
  if (!choice.analytics) return;
  if (!isRuntimeMeasurementEligible(config, window.location)) return;

  clearDisableFlags(config);
  if (config.pageType === 'moving') {
    loadVerifiedMovingGtm(config);
  } else if (config.pageType === 'clearance') {
    loadVerifiedClearanceGa4(config);
  }
}

function persistChoiceCookie(choice) {
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(choice))}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
}

function initConsentManager() {
  const banner = document.querySelector('[data-consent-banner]');
  if (!banner) return;

  const config = getMeasurementConfig();
  const legacy = isLegacyMode(config);
  const preferences = banner.querySelector('[data-consent-preferences]');
  const analyticsInput = banner.querySelector('[data-consent-analytics]');
  const advertisingInput = banner.querySelector('[data-consent-advertising]');
  const customize = banner.querySelector('[data-consent-customize]');
  const save = banner.querySelector('[data-consent-save]');
  const manage = document.querySelector('[data-consent-manage]');

  let choice = readChoice();
  let reopenedFromFooter = false;

  const quoteFragment = () => window.location.hash === '#quote-form'
    ? document.querySelector('form#quote-form[data-quote-form="quote"][tabindex="-1"]')
    : null;

  const applyChoice = (next, persist = true) => {
    const previousChoice = choice;
    const hadLoadedScripts = Boolean(window.__zqGtmLoaded || window.__zqGtagLoaded || window.__zqMetaPixelLoaded);

    choice = {
      version: 1,
      analytics: Boolean(next.analytics),
      advertising: legacy ? Boolean(next.advertising) : false,
      updatedAt: Date.now(),
    };
    window.__zqConsentChoice = choice;

    const updates = consentUpdate(choice, config.mode);
    pushConsentUpdate(updates);

    if (persist) {
      persistChoiceCookie(choice);
    }

    const revokedAnalytics = Boolean((previousChoice?.analytics || hadLoadedScripts) && !choice.analytics);
    if (revokedAnalytics) {
      activateWithdrawalKillSwitch(config, choice);
    } else {
      removeRevokedCookies(choice, config.mode);
    }

    window.dispatchEvent(new CustomEvent('zq:consent-updated', { detail: { ...choice } }));

    if (!revokedAnalytics) {
      loadOptionalTags(choice, config);
    }

    banner.hidden = true;
    if (manage) manage.hidden = false;

    if (revokedAnalytics && hadLoadedScripts && !hasDirtyEnquiryForm() && !window.__zqFormSubmitting) {
      window.location.reload();
      return;
    }

    if (reopenedFromFooter && manage) {
      manage.focus({ preventScroll: true });
    } else {
      (quoteFragment() || document.querySelector('.skip-link, a.brand'))?.focus({ preventScroll: true });
    }
    reopenedFromFooter = false;
  };

  const openPreferences = () => {
    if (analyticsInput) analyticsInput.checked = Boolean(choice?.analytics);
    if (advertisingInput) advertisingInput.checked = legacy ? Boolean(choice?.advertising) : false;
    if (preferences) preferences.hidden = false;
    if (customize) {
      customize.hidden = true;
      customize.setAttribute('aria-expanded', 'true');
    }
    if (save) save.hidden = false;
    banner.hidden = false;
    if (manage) manage.hidden = true;
    analyticsInput?.focus();
  };

  banner.querySelector('[data-consent-accept]')?.addEventListener('click', () => {
    applyChoice({ analytics: true, advertising: legacy });
  });
  banner.querySelector('[data-consent-reject]')?.addEventListener('click', () => {
    applyChoice({ analytics: false, advertising: false });
  });
  customize?.addEventListener('click', openPreferences);
  save?.addEventListener('click', () => {
    applyChoice({
      analytics: Boolean(analyticsInput?.checked),
      advertising: legacy ? Boolean(advertisingInput?.checked) : false,
    });
  });
  manage?.addEventListener('click', () => {
    reopenedFromFooter = true;
    openPreferences();
  });

  // Handle back/forward cache restoration cleanly: re-read persisted consent and revoke if withdrawn.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    const latest = readChoice();
    const hadLoaded = Boolean(window.__zqGtmLoaded || window.__zqGtagLoaded || window.__zqMetaPixelLoaded);
    if (!latest || !latest.analytics) {
      choice = latest;
      window.__zqConsentChoice = latest;
      const denied = consentUpdate({ analytics: false, advertising: false }, config.mode);
      pushConsentUpdate(denied);
      if (hadLoaded) {
        activateWithdrawalKillSwitch(config, { analytics: false, advertising: false });
        if (!hasDirtyEnquiryForm() && !window.__zqFormSubmitting) {
          window.location.reload();
        }
      }
      if (!latest) {
        banner.hidden = false;
        if (manage) manage.hidden = true;
      }
    }
  });

  if (choice) {
    window.__zqConsentChoice = choice;
    loadOptionalTags(choice, config);
    if (manage) manage.hidden = false;
  } else {
    window.__zqConsentChoice = null;
    banner.hidden = false;
    if (manage) manage.hidden = true;
    // Keep the non-modal notice available without stealing an explicit quote deep link.
    if (!quoteFragment()) banner.querySelector('[data-consent-accept]')?.focus({ preventScroll: true });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initConsentManager, { once: true });
} else {
  initConsentManager();
}

export { consentUpdate, readChoice };
