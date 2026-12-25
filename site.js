import { setupFooterNavigation, setupHeaderDetails, setupStickyCta } from "./site-navigation.mjs";
import { calculateMovingEstimate, calculatorEstimate, callOutHours, formatMoney, incExPhrase, minimumBookingHours, priceLines } from "./site-src/data/pricing-math.mjs";
import { clearDraft, contactSizeIndex, contactValues, packageReview, readDraft, recommendPackage, reviewToken, writeDraft } from "./site-src/data/move-draft.mjs";
import { consumeBrief, pendingBrief, readBrowserStorage } from "./site-src/resources/brief-transfer.mjs";
import { isClearancePathname, normalizeCtaLocation } from "./site-src/data/measurement-config.mjs";

// Ex-GST cents per 30 minutes, injected at build time from site-src/data/business.mjs (see scripts/build-site.mjs).
const RATE_EX_GST_CENTS = __ZQ_RATE_EX_GST_CENTS__;
// "<inc> / 30 min inc GST (<ex> ex GST)": the GST-inclusive rate leads, the ex-GST rate follows, labelled.
const packageRateText = (key) => incExPhrase(priceLines(RATE_EX_GST_CENTS[key]), "/ 30 min");
// Observed Ads conversion requests started 0.16-1s after an accepted submission.
const CONVERSION_HOLD_MS = 1500;
const VERIFIED_CONVERSION_HOLD_MS = 500;
// Owner-approved (AGENTS.md): after Web3Forms confirms success, the form ignores further submits until the thank-you
// navigation starts, for at most this long. Nothing is ignored before the provider responds.
const CONFIRMED_SUBMIT_WINDOW_MS = 2000;
const ATTRIBUTION_STORAGE_KEY = "zq_attribution_v7";
const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
];
let analyticsModulePromise;

function loadAnalyticsModule() {
  if (!analyticsModulePromise) {
    analyticsModulePromise = import("./analytics.mjs").catch((error) => {
      analyticsModulePromise = undefined;
      throw error;
    });
  }
  return analyticsModulePromise;
}

function withAnalytics(callback) {
  loadAnalyticsModule()
    .then(callback)
    .catch(() => {});
}

function runWhenIdle(callback, timeout = 2500) {
  window.addEventListener(
    "load",
    () => {
      window.setTimeout(() => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(callback, { timeout: 1500 });
          return;
        }

        callback();
      }, timeout);
    },
    { once: true },
  );
}

function isLegacyMeasurementMode() {
  const mode = window.__zqMeasurementConfig?.mode;
  if (mode) return mode === "legacy";
  return Boolean(window.__analyticsConfig);
}

function trackingStorageConsent() {
  const win = typeof window === "undefined" ? null : window;
  if (win?.__zqAnalyticsRevoked) return { ads: false, analytics: false };
  let ads = "denied", analytics = "denied";
  for (const entry of win?.dataLayer || []) {
    if (entry?.[0] !== "consent" || !["default", "update"].includes(entry[1])) continue;
    if (entry[2]?.ad_storage) ads = entry[2].ad_storage;
    if (entry[2]?.analytics_storage) analytics = entry[2].analytics_storage;
  }
  return { ads: ads === "granted", analytics: analytics === "granted" };
}

function attributionStorageAllowed() {
  if (!isLegacyMeasurementMode()) return false;
  const { ads, analytics } = trackingStorageConsent();
  return ads && analytics;
}

function getStoredAttribution() {
  if (!attributionStorageAllowed()) return {};
  try {
    const raw = window.sessionStorage?.getItem(ATTRIBUTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function captureAttributionLite() {
  if (!attributionStorageAllowed()) {
    try { window.sessionStorage?.removeItem(ATTRIBUTION_STORAGE_KEY); } catch {}
    return {};
  }
  let params;
  try {
    params = new URL(window.location.href).searchParams;
  } catch {
    params = null;
  }
  const captured = {};
  ATTRIBUTION_KEYS.forEach((key) => {
    const value = params?.get(key);
    if (value) {
      captured[key] = value;
    }
  });

  if (Object.keys(captured).length === 0) {
    return getStoredAttribution();
  }

  const next = {
    ...getStoredAttribution(),
    ...captured,
    landing_page: `${window.location.pathname}${window.location.search}`,
    captured_at: new Date().toISOString(),
  };

  try {
    window.sessionStorage?.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
  } catch {}

  return next;
}

function scheduleAnalyticsInit() {
  captureAttributionLite();
  if (!isLegacyMeasurementMode()) {
    withAnalytics((analytics) => analytics.initAnalytics());
    return;
  }
  runWhenIdle(() => withAnalytics((analytics) => analytics.initAnalytics()), 1500);
}

function trackWhatsAppClick(...args) { withAnalytics((analytics) => analytics.trackWhatsAppClick(...args)); }
function trackCallClick(...args) { withAnalytics((analytics) => analytics.trackCallClick(...args)); }
function trackEmailClick(...args) { withAnalytics((analytics) => analytics.trackEmailClick(...args)); }
function trackClearanceCtaClick(...args) { withAnalytics((analytics) => analytics.trackClearanceCtaClick(...args)); }
function trackMovingQuoteError(...args) { withAnalytics((analytics) => analytics.trackMovingQuoteError(...args)); }
function trackQuoteDiagnostic(...args) { withAnalytics((analytics) => analytics.trackQuoteDiagnostic(...args)); }
function trackQuoteValidationError(...args) { withAnalytics((analytics) => analytics.trackQuoteValidationError(...args)); }
function trackFormStart(...args) { withAnalytics((analytics) => analytics.trackFormStart(...args)); }
function trackMobileMenuOpen(...args) { withAnalytics((analytics) => analytics.trackMobileMenuOpen(...args)); }
function trackOutboundClick(...args) { withAnalytics((analytics) => analytics.trackOutboundClick(...args)); }
function trackQuoteClick(...args) { withAnalytics((analytics) => analytics.trackQuoteClick(...args)); }
function trackStickyCtaClick(...args) { withAnalytics((analytics) => analytics.trackStickyCtaClick(...args)); }
function trackPricePageCTA(...args) { withAnalytics((analytics) => analytics.trackPricePageCTA(...args)); }
function trackSuburbCTA(...args) { withAnalytics((analytics) => analytics.trackSuburbCTA(...args)); }
function trackServiceCTA(...args) { withAnalytics((analytics) => analytics.trackServiceCTA(...args)); }

// Polyfill for WeakSet to support legacy mobile browsers
if (typeof WeakSet === "undefined") {
  class WeakSetPolyfill {
    constructor(iterable) {
      this._id = "__weakset_" + Math.random().toString(36).slice(2);
      if (iterable) {
        for (const item of iterable) {
          this.add(item);
        }
      }
    }
    add(obj) {
      if (obj && typeof obj === "object") {
        Object.defineProperty(obj, this._id, {
          value: true,
          writable: true,
          configurable: true,
        });
      }
      return this;
    }
    has(obj) {
      return !!(obj && Object.prototype.hasOwnProperty.call(obj, this._id));
    }
    delete(obj) {
      if (this.has(obj)) {
        delete obj[this._id];
        return true;
      }
      return false;
    }
  }
  globalThis.WeakSet = WeakSetPolyfill;
}

document.documentElement.classList.add("js");

const footerYears = document.querySelectorAll("[data-year]");
const siteHeader = document.querySelector(".site-header");
// Planning forms calculate on-device; enquiry state and local preview redirects must ignore them.
const forms = Array.from(document.querySelectorAll("form")).filter(form => !form.closest(".planning-tool"));
const quoteForms = Array.from(
  document.querySelectorAll('form[data-quote-form="quote"]'),
);
const quoteDateFields = Array.from(
  document.querySelectorAll('input[type="date"][name*="date"]'),
).filter(field => !field.closest(".planning-tool"));
const SOCIAL_PROFILES = {
  facebook: "",
  instagram: "",
  linkedin: "",
  youtube: "",
};

function setCurrentYear() {
  if (footerYears.length === 0) {
    return;
  }

  const year = String(new Date().getFullYear());
  footerYears.forEach((node) => {
    node.textContent = year;
  });
}

function setQuoteDateMinimum() {
  if (quoteDateFields.length === 0) {
    return;
  }

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const minDate = today.toISOString().slice(0, 10);

  quoteDateFields.forEach((field) => {
    field.min = minDate;
  });
}

const submitButtonContents = new WeakMap();

function rememberSubmitButtonContents(button) {
  if (!submitButtonContents.has(button)) {
    submitButtonContents.set(button, Array.from(button.childNodes));
  }
}

function restoreSubmitButtonContents(button) {
  const contents = submitButtonContents.get(button);
  if (contents) button.replaceChildren(...contents);
}

function setupFormState() {
  if (forms.length === 0) {
    return;
  }

  forms.forEach((form) => {
    if (form.getAttribute("data-quote-form") === "quote") {
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (!submitButton) {
      return;
    }

    rememberSubmitButtonContents(submitButton);
    if (!submitButton.dataset.defaultLabel) {
      submitButton.dataset.defaultLabel =
        submitButton.textContent?.trim() ?? "Get My Moving Quote";
    }

    form.addEventListener("submit", (event) => {
      if (submitButton.dataset.submitting === "true") {
        event.preventDefault();
        return;
      }

      submitButton.dataset.submitting = "true";
      submitButton.disabled = true;
      submitButton.textContent = "Sending request...";
    });
  });

  window.addEventListener("pageshow", () => {
    forms.forEach((form) => {
      if (form.getAttribute("data-quote-form") === "quote") return;
      const submitButton = form.querySelector('button[type="submit"]');
      if (!submitButton) {
        return;
      }

      submitButton.disabled = false;
      submitButton.dataset.submitting = "false";
      restoreSubmitButtonContents(submitButton);
    });
  });
}

function updateFormStepAccessibility(form, activeStepIndex) {
  const fieldsets = Array.from(form.querySelectorAll("fieldset.quote-form-group"));
  if (fieldsets.length === 0) {
    return;
  }

  const hasHiddenSteps = form.hasAttribute("data-multi-step-form");
  if (!hasHiddenSteps || activeStepIndex < 0) {
    fieldsets.forEach((fieldset) => {
      fieldset.removeAttribute("aria-hidden");
      fieldset.querySelectorAll("input, select, textarea").forEach((el) => {
        if (el.getAttribute("tabindex") === "-1") {
          el.removeAttribute("tabindex");
        }
      });
    });
    return;
  }

  fieldsets.forEach((fieldset, idx) => {
    if (idx === activeStepIndex) {
      fieldset.removeAttribute("aria-hidden");
      fieldset.querySelectorAll("input, select, textarea").forEach((el) => el.removeAttribute("tabindex"));
    } else {
      fieldset.setAttribute("aria-hidden", "true");
      fieldset.querySelectorAll("input, select, textarea").forEach((el) => el.setAttribute("tabindex", "-1"));
    }
  });
}

function setupQuoteFormStepAccessibility() {
  quoteForms.forEach((form) => {
    const fieldsets = Array.from(form.querySelectorAll("fieldset.quote-form-group"));
    const stepPills = Array.from(form.querySelectorAll(".step-pill"));
    if (fieldsets.length === 0) {
      return;
    }

    const syncActiveStep = (activeStepIndex) => {
      stepPills.forEach((pill, idx) => {
        const isActive = idx === activeStepIndex;
        pill.classList.toggle("is-active", isActive);
        if (isActive) {
          pill.setAttribute("aria-current", "step");
        } else {
          pill.removeAttribute("aria-current");
        }
      });

      updateFormStepAccessibility(
        form,
        form.hasAttribute("data-multi-step-form") ? activeStepIndex : -1,
      );
    };

    syncActiveStep(0);
    fieldsets.forEach((fieldset, idx) => {
      fieldset.addEventListener("focusin", () => syncActiveStep(idx));
    });
  });
}

function isServiceContextPage() {
  return document.body.classList.contains("page-service-local")
    || document.body.classList.contains("page-service-furniture")
    || document.body.classList.contains("page-service-operations")
    || document.body.classList.contains("page-service-packing")
    || document.body.classList.contains("page-suburb")
    || document.body.classList.contains("page-guide-article");
}

function isSuburbContextPage() {
  return document.body.classList.contains("page-suburb");
}

function isPriceContextPage() {
  return [
    "/cheap-removalists-adelaide/",
    "/affordable-removalists-adelaide/",
    "/removalist-cost-adelaide/",
    "/moving-quotes-adelaide/",
    "/fixed-price-removalists-adelaide/",
    "/budget-removalists-adelaide/",
  ].includes(window.location.pathname);
}

function inferClickLocation(anchor) {
  if (!isLegacyMeasurementMode()) {
    return normalizeCtaLocation(anchor);
  }
  const explicitLocation = anchor.getAttribute("data-lead-location");
  if (anchor.closest("#sticky-cta")) {
    return "sticky_cta";
  }
  if (anchor.closest(".site-header")) {
    return "header";
  }
  if (anchor.closest("footer")) {
    return "footer";
  }
  return explicitLocation || document.body.className || window.location.pathname;
}

function syncQuoteFormHiddenFields() {
  if (quoteForms.length === 0) {
    return;
  }

  const attribution = getStoredAttribution();
  const attributionFieldMap = {
    utm_source: attribution.utm_source || "",
    utm_medium: attribution.utm_medium || "",
    utm_campaign: attribution.utm_campaign || "",
    utm_content: attribution.utm_content || "",
    utm_term: attribution.utm_term || "",
    gclid: attribution.gclid || "",
    gbraid: attribution.gbraid || "",
    wbraid: attribution.wbraid || "",
    fbclid: attribution.fbclid || "",
    landing_page: attribution.landing_page || "",
    captured_at: attribution.captured_at || "",
  };

  quoteForms.forEach((form) => {
    for (const [fieldName, fieldValue] of Object.entries(attributionFieldMap)) {
      const field = form.querySelector(`input[name="${fieldName}"][data-attribution-field="${fieldName}"]`);
      if (field) {
        field.value = fieldValue;
      }
    }

    let sourcePageField = form.querySelector('input[name="source_page"]');
    if (!sourcePageField) {
      sourcePageField = document.createElement("input");
      sourcePageField.type = "hidden";
      sourcePageField.name = "source_page";
      form.appendChild(sourcePageField);
    }
    sourcePageField.value = window.location.href;
  });
}

function setupConversionTracking() {
  if (window.__zqContactTracking) return;
  window.__zqContactTracking = true;
  const trackedForms = new WeakSet();
  const formStartStoragePrefix = "zq_form_started:";

  const handleFirstEdit = (event) => {
    const target = event.target;
    if (!target || typeof target.matches !== "function") return;
    if (!target.matches('input:not([type="hidden"]), select, textarea')) return;
    const form = target.closest?.('form[data-quote-form="quote"]');
    if (!form) return;
    form.dataset.zqDirty = "true";
    if (trackedForms.has(form)) return;
    trackedForms.add(form);

    const formName = form.getAttribute("data-form-name") || form.id || "quote_form";
    if (isLegacyMeasurementMode()) {
      const storageKey = `${formStartStoragePrefix}${window.location.pathname}:${formName}`;
      try {
        if (window.sessionStorage?.getItem(storageKey) === "1") return;
        window.sessionStorage?.setItem(storageKey, "1");
      } catch {}
    }
    // Never replay an edit that happened before analytics consent was granted.
    if (!trackingStorageConsent().analytics && !isLegacyMeasurementMode()) return;
    trackFormStart("quote_form");
  };

  document.addEventListener("input", handleFirstEdit, true);
  document.addEventListener("change", handleFirstEdit, true);

  document.addEventListener("click", (event) => {
    const anchor = event.target?.closest?.("a[href]");
    if (!anchor) {
      return;
    }

    const href = anchor.getAttribute("href") || "";
    if (/^tel:(?:\+?61|0)433[\s-]*819[\s-]*989$/i.test(href.replace(/[() ]/g, ""))) {
      trackCallClick(inferClickLocation(anchor));
      return;
    }

    if (isLegacyMeasurementMode() && /^https:\/\/(?:wa\.me\/|(?:api|web)\.whatsapp\.com\/send(?:[?\/]|$))/i.test(href)) {
      trackWhatsAppClick(inferClickLocation(anchor));
      return;
    }

    if (href.startsWith("mailto:")) {
      trackEmailClick(inferClickLocation(anchor));
      return;
    }

    const isOutbound = /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin);
    if (isOutbound) {
      trackOutboundClick(href);
      return;
    }

    if (!isLegacyMeasurementMode()) {
      try {
        const parsed = new URL(href, window.location.origin);
        if (parsed.origin === window.location.origin && isClearancePathname(parsed.pathname)) {
          trackClearanceCtaClick(inferClickLocation(anchor));
          return;
        }
      } catch {}
    }

    if (!href.includes("#quote-form") && href !== "#premium-quote" && href !== "/contact-us/") {
      return;
    }

    const location = inferClickLocation(anchor);
    if (anchor.closest("#sticky-cta")) {
      trackStickyCtaClick(location);
    } else {
      trackQuoteClick(location);
    }

    if (isLegacyMeasurementMode()) {
      if (isPriceContextPage()) {
        trackPricePageCTA(window.location.pathname);
      } else if (isSuburbContextPage()) {
        trackSuburbCTA(window.location.pathname);
      } else if (isServiceContextPage()) {
        trackServiceCTA(window.location.pathname);
      }
    }
  });
}

function setupFooterSocialLinks() {
  const section = document.querySelector("[data-social-section]");
  const list = document.querySelector("[data-social-links]");
  if (!section || !list) {
    return;
  }

  const entries = Object.entries(SOCIAL_PROFILES).filter(([, url]) => typeof url === "string" && url.trim());
  if (entries.length === 0) {
    section.hidden = true;
    return;
  }

  list.innerHTML = entries
    .map(([network, url]) => `<li><a href="${url}" rel="noopener noreferrer" target="_blank">${network[0].toUpperCase()}${network.slice(1)}</a></li>`)
    .join("");
  section.hidden = false;
}

async function copyAcceptedQuote(payload, submissionId) {
  const copy = {
    submission_id: submissionId,
    source_page: window.location.pathname,
    move_details: payload.message,
  };
  for (const field of [
    "name", "email", "phone", "pickup_suburb", "dropoff_suburb", "move_date",
    "move_scope", "crew_package", "property_type", "move_size", "pickup_access",
    "dropoff_access", "packing_required", "attached_inventory", "inventory_special_items", "access_notes",
  ]) {
    if (typeof payload[field] === "string" && payload[field]) copy[field] = payload[field];
  }
  await fetch("/api/operations-booking/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    redirect: "error",
    referrerPolicy: "origin",
    credentials: "omit",
    body: JSON.stringify(copy),
  });
}

function setupQuoteForms() {
  if (quoteForms.length === 0) {
    return;
  }

  syncQuoteFormHiddenFields();

  quoteForms.forEach((form) => {
    if ("IntersectionObserver" in window) {
      const viewObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          trackQuoteDiagnostic("zq_quote_form_view");
          viewObserver.disconnect();
        }
      });
      viewObserver.observe(form);
    }

    // Native validation fires one "invalid" event per rejected field and then stops the submit, so
    // report only the first field of each attempt. Native validation itself is left untouched.
    let validationReported = false;
    form.addEventListener("invalid", (event) => {
      if (validationReported) return;
      validationReported = true;
      window.setTimeout(() => { validationReported = false; }, 0);
      trackQuoteValidationError(event.target?.getAttribute?.("name") || "");
    }, true);

    let confirmedUntil = 0;
    form.addEventListener("submit", async (event) => {
      // The browser dispatches submit only after its native required/type validation passes.
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (Date.now() < confirmedUntil) return;
      setQuoteFormFeedback(form, "Sending your quote request…");

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      // Web3Forms recommends omitting the HTML redirect field for JSON requests. Keep it in the
      // markup for the no-JavaScript POST fallback; this path redirects only after provider success.
      delete payload.redirect;

      let result;
      window.__zqFormSubmitting = true;
      try {
        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(50000),
        });
        try {
          result = await response.json();
        } catch {
          throw new Error("The quote service returned an unreadable response.");
        }
        if (!response.ok || result?.success !== true) {
          const error = new Error("Web3Forms did not confirm this request.");
          const providerMessage = typeof result?.message === "string"
            ? result.message
            : typeof result?.body?.message === "string" ? result.body.message : "";
          // Only an explicit rejection or HTTP failure has a provider explanation.
          // A 200 without success:true is unconfirmed, so keep the confirmation message.
          if ((response.ok === false || result?.success === false) && providerMessage.trim()) {
            error.providerMessage = providerMessage;
          }
          throw error;
        }
      } catch (error) {
        window.__zqFormSubmitting = false;
        if (isLegacyMeasurementMode()) {
          trackQuoteDiagnostic("zq_quote_submission_error", "web3forms_rejected_or_unavailable");
        } else {
          trackMovingQuoteError();
        }
        setQuoteFormFeedback(
          form,
          error?.providerMessage || (error instanceof Error && error.message !== "Failed to fetch"
            ? error.message
            : "Could not send your quote request. Please try again or call ZQ Removals."),
          "error",
        );
        return;
      }

      confirmedUntil = Date.now() + CONFIRMED_SUBMIT_WINDOW_MS;
      const submissionId = window.crypto.randomUUID();
      void copyAcceptedQuote(payload, submissionId).catch(() => {
        // Web3Forms already accepted the enquiry. Never retry it or delay navigation.
      });
      const rawFormName = form.getAttribute("data-form-name") || form.id || "quote_form";
      const sourceForm = isLegacyMeasurementMode() ? rawFormName : "quote_form";
      try {
        const analytics = await loadAnalyticsModule();
        if (analytics.trackFormSuccess(sourceForm, submissionId) && analytics.conversionHoldRequired()) {
          const holdMs = isLegacyMeasurementMode() ? CONVERSION_HOLD_MS : VERIFIED_CONVERSION_HOLD_MS;
          setQuoteFormFeedback(form, "Request received. Opening your confirmation page…", "success");
          await new Promise((resolve) => window.setTimeout(resolve, holdMs));
        }
      } catch {
        // A provider-confirmed submission must still reach its confirmation page if analytics is blocked.
      } finally {
        window.__zqFormSubmitting = false;
      }

      // The enquiry was accepted; the next one must not inherit this move.
      try {
        const storage = window.sessionStorage;
        clearDraft(storage);
        storage.removeItem(CALCULATOR_STORAGE_KEY);
      } catch {
        // Storage restrictions must not interrupt the confirmation redirect.
      }
      window.location.assign("/thank-you/");
    });
  });

  window.addEventListener("pageshow", () => {
    window.__zqFormSubmitting = false;
    syncQuoteFormHiddenFields();
  });
}

function setQuoteFormFeedback(form, message, state = "") {
  const feedback = form.querySelector("[data-form-feedback]");
  if (!feedback) return;
  feedback.textContent = message;
  feedback.classList.remove("is-success", "is-error", "zq-entrance", "animate__animated", "animate__fadeIn");
  if (state === "success") {
    feedback.classList.add("is-success");
    playEntrance(feedback);
    return;
  }
  if (state === "error") feedback.classList.add("is-error");
}

function ensureHiddenField(form, name, value) {
  let input = form.querySelector(`input[name="${name}"]`);
  if (!input) {
    input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    form.appendChild(input);
  }

  input.value = value;
}

function toSafeLocalSuccessPath(rawPath, fallbackPath = "/thank-you.html") {
  if (typeof rawPath !== "string" || rawPath.trim() === "") {
    return fallbackPath;
  }

  try {
    const parsed = new URL(rawPath, window.location.origin);
    const protocol = parsed.protocol.toLowerCase();
    const isHttpProtocol = protocol === "http:" || protocol === "https:";
    if (!isHttpProtocol || parsed.origin !== window.location.origin) {
      return fallbackPath;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallbackPath;
  }
}

function setupLocalFormPreview() {
  const localPreviewHosts = new Set(["127.0.0.1", "localhost"]);
  if (!localPreviewHosts.has(window.location.hostname)) {
    return;
  }

  forms.forEach((form) => {
    if (form.getAttribute("data-quote-form") === "quote") {
      return;
    }

    const successPath = toSafeLocalSuccessPath(
      form.getAttribute("data-dev-success"),
      "/thank-you.html",
    );

    form.addEventListener("submit", (event) => {
      if (!form.reportValidity()) {
        return;
      }

      event.preventDefault();
      window.location.assign(successPath);
    });
  });
}

function setupHeaderState() {
  if (!siteHeader) {
    return;
  }

  const syncState = () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 18);
  };

  requestAnimationFrame(syncState);
  window.addEventListener("scroll", syncState, { passive: true });
}

// Never pre-hide content: a negative delay starts Animate.css fadeIn already visible.
function playEntrance(node) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  node.classList.add("zq-entrance", "animate__animated", "animate__fadeIn");
  node.addEventListener("animationend", () => {
    node.classList.remove("zq-entrance", "animate__animated", "animate__fadeIn");
  }, { once: true });
}

function setupEntranceAnimations() {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches) return;
  const nodes = document.querySelectorAll(
    ".page-home .zqh-service-card, .page-home .zq-v2-service-card, .page-home .zq-v2-trust-cards > article, " +
    ".testimonial-card, .google-review-card, .rate-table, #truck-selection .hero-truck-card"
  );
  // Unsupported browsers retain the fully visible, static experience.
  if (!("IntersectionObserver" in window) || !nodes.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      playEntrance(entry.target);
    });
  }, { threshold: 0.08 });
  nodes.forEach((node) => observer.observe(node));
  preference.addEventListener("change", () => {
    if (!preference.matches) return;
    observer.disconnect();
    document.querySelectorAll(".zq-entrance").forEach((node) => {
      node.classList.remove("zq-entrance", "animate__animated", "animate__fadeIn");
    });
  });
}

function setupRevealAnimations() {
  setupEntranceAnimations();
  const revealSelectors = [
    ".home-redesign-section-heading",
    ".home-editorial-service",
    ".home-editorial-process-grid > li",
    ".home-premium-feature-grid > article",
    ".home-premium-stats-grid > article",
    ".home-redesign-review-grid > article",
    ".home-redesign-route-grid > a",
    ".home-redesign-guide-grid > a",
    ".service-card",
    ".value-card",
    ".route-card",
    ".testimonial-card",
    ".timeline-card",
    ".proof-card",
    ".quote-form-shell",
  ];
  const nodes = Array.from(
    document.querySelectorAll(`.reveal-on-scroll, ${revealSelectors.join(", ")}`),
  );
  if (nodes.length === 0) {
    return;
  }

  nodes.forEach((node) => {
    node.classList.add("reveal-on-scroll");
    node.classList.add("is-visible");
    node.style.removeProperty("--reveal-delay");
  });
}

function setupInteractiveSpotlights() {
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches === false) {
    return;
  }

  const targets = document.querySelectorAll(
    "body.page-home .zqh-service-card, body.page-home .zq-v2-service-card, body.page-home .zq-v2-trust-cards article, body.page-home .zq-v2-gallery-grid figure, body.page-home .zqh-gallery figure",
  );

  targets.forEach((target) => {
    target.addEventListener("pointermove", (event) => {
      const bounds = target.getBoundingClientRect();
      target.style.setProperty("--spotlight-x", `${event.clientX - bounds.left}px`);
      target.style.setProperty("--spotlight-y", `${event.clientY - bounds.top}px`);
    });
    target.addEventListener("pointerleave", () => {
      target.style.removeProperty("--spotlight-x");
      target.style.removeProperty("--spotlight-y");
    });
  });
}

function setupAnimatedCounters() {
  const counters = Array.from(document.querySelectorAll("[data-count]"));
  if (counters.length === 0) {
    return;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatCounter = (node, value) => {
    const decimals = Number.parseInt(node.dataset.decimals ?? "0", 10);
    const suffix = node.dataset.suffix ?? "";
    node.textContent = `${value.toFixed(decimals)}${suffix}`;
  };

  const animateCounter = (node) => {
    const target = Number.parseFloat(node.dataset.count ?? "0");
    if (!Number.isFinite(target) || reduceMotion) {
      formatCounter(node, target || 0);
      return;
    }

    const duration = 1100;
    const startedAt = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      formatCounter(node, target * eased);
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  };

  if (typeof window.IntersectionObserver !== "function") {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.55 },
  );

  counters.forEach((counter) => observer.observe(counter));
}

// Long optional blocks start closed on phones. They stay open without JavaScript.
function setupPhoneFolds() {
  if (!window.matchMedia("(max-width: 640px)").matches) return;
  const folds = Array.from(document.querySelectorAll("details[data-phone-fold]"));
  let hasEstimate = false;
  try {
    hasEstimate = Boolean(readBrowserStorage("sessionStorage")?.getItem("zq-calculator-v2"));
  } catch {
    // Blocked storage only means there is no earlier estimate to show.
  }
  // A link to the block, or to anything inside it, arrives with it open.
  const isTargeted = (fold) => {
    const target = document.getElementById(window.location.hash.slice(1));
    return Boolean(target && (target.contains(fold) || fold.contains(target)));
  };
  folds.forEach((fold) => {
    fold.open = isTargeted(fold) || (hasEstimate && Boolean(fold.closest("#calculator")));
  });
  window.addEventListener("hashchange", () => {
    folds.filter(isTargeted).forEach((fold) => { fold.open = true; });
  });
}

// Phones fill the quote form in three steps. Groups only ever get revealed, so without
// JavaScript, and on wider screens, it stays one form.
function setupQuoteSteps() {
  if (!window.matchMedia("(max-width: 640px)").matches) return;
  document.querySelectorAll('form[data-quote-form="quote"]').forEach((form) => {
    const truck = form.querySelector(".quote-package-group");
    const contact = truck?.nextElementSibling;
    if (!contact?.matches("fieldset")) return;
    const later = [[truck], [contact, form.querySelector(".quote-form-message"), form.querySelector(".quote-form-footer")].filter(Boolean)];
    let shown = 0;
    const next = document.createElement("button");
    next.type = "button";
    next.className = "quote-step-next button";

    const fieldsBefore = (element) => Array.from(form.querySelectorAll("input, select, textarea"))
      .filter((field) => field.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
    const place = () => {
      if (shown === later.length) {
        next.remove();
        return;
      }
      next.textContent = shown ? "Continue to your contact details" : "Continue to truck choice";
      later[shown][0].before(next);
    };
    const reveal = () => {
      later[shown].forEach((element) => { element.hidden = false; });
      shown += 1;
      place();
    };

    later.flat().forEach((element) => { element.hidden = true; });
    place();
    next.addEventListener("click", () => {
      const invalid = fieldsBefore(next).find((field) => !field.checkValidity());
      if (invalid) {
        invalid.reportValidity();
        return;
      }
      const opened = later[shown];
      reveal();
      opened[0].querySelector("input, select, textarea")?.focus({ preventScroll: true });
      opened[0].scrollIntoView({ block: "start" });
    });
    // Enter would submit past the hidden steps, so it behaves like Continue until all are open.
    form.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || shown === later.length || !event.target.matches("input, select")) return;
      event.preventDefault();
      next.click();
    });
    form.addEventListener("zq:show-quote-steps", () => {
      while (shown < later.length) reveal();
    });
  });
}

// The truck drives across once when the steps come into view. It can be replayed.
function setupMoveJourney() {
  const journey = document.querySelector("[data-move-journey]");
  if (!journey || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const replay = journey.querySelector("[data-journey-replay]");
  const play = () => {
    journey.classList.remove("is-playing");
    void journey.offsetWidth;
    journey.classList.add("is-playing");
  };
  replay.addEventListener("click", play);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    replay.hidden = false;
    play();
  }, { threshold: 1 });
  observer.observe(journey);
}

let serviceAreaMapsPromise;

function loadServiceAreaMaps(apiKey) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (!serviceAreaMapsPromise) {
    serviceAreaMapsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async`;
      script.async = true;
      script.defer = true;
      script.onload = () => window.google?.maps ? resolve(window.google.maps) : reject(new Error("Google Maps unavailable"));
      script.onerror = () => reject(new Error("Google Maps failed to load"));
      document.head.appendChild(script);
    });
  }
  return serviceAreaMapsPromise;
}

function setupServiceAreaLocator() {
  const locator = document.querySelector("[data-service-area-locator]");
  if (!locator) return;
  let config;
  try { config = JSON.parse(locator.dataset.mapConfig || "{}"); } catch { config = {}; }
  const mapNode = locator.querySelector("[data-service-area-map]");
  const status = locator.querySelector("[data-service-area-status]");
  const links = Array.from(locator.querySelectorAll("[data-service-area-link]"));
  const search = locator.querySelector("[data-service-area-search]");
  const filterAreas = (query) => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = links.filter((link) => link.dataset.areaName.toLowerCase().includes(normalizedQuery));
    links.forEach((link) => {
      link.closest("li").hidden = normalizedQuery !== "" && !matches.includes(link);
    });
    if (status && normalizedQuery) {
      status.textContent = matches.length
        ? `${matches.length} service area${matches.length === 1 ? "" : "s"} match your search.`
        : "No matching service area. Try another Adelaide suburb.";
    }
    return matches;
  };
  let map;
  const focusArea = (link) => {
    const position = { lat: Number(link.dataset.lat), lng: Number(link.dataset.lng) };
    if (map) {
      map.panTo(position);
      map.setZoom(12);
    }
    links.forEach((item) => item.removeAttribute("aria-current"));
    link.setAttribute("aria-current", "true");
    if (status) status.textContent = `${link.dataset.areaName} is a ZQ Removals service area.`;
  };
  search?.addEventListener("input", () => filterAreas(search.value));
  search?.addEventListener("change", () => {
    const match = filterAreas(search.value)[0];
    if (match) focusArea(match);
  });
  links.forEach((link) => link.addEventListener("click", () => focusArea(link)));
  const start = () => {
    if (!config.apiKey || !mapNode) {
      if (status) status.textContent = "Choose a service area below to view its removalist page.";
      return;
    }
    loadServiceAreaMaps(config.apiKey).then((maps) => {
      mapNode.replaceChildren();
      const mapOptions = { center: config.center, zoom: config.zoom || 10, fullscreenControl: true, mapTypeControl: false, streetViewControl: false, zoomControl: true };
      if (config.mapId) mapOptions.mapId = config.mapId;
      map = new maps.Map(mapNode, mapOptions);
      links.forEach((link) => {
        const marker = new maps.Marker({ map, position: { lat: Number(link.dataset.lat), lng: Number(link.dataset.lng) }, title: `${link.dataset.areaName} service area` });
        marker.addListener("click", () => focusArea(link));
      });
      if (status) status.textContent = "Select a pin or service area to focus the map.";
    }).catch(() => {
      if (status) status.textContent = "The interactive map is unavailable. Use the service-area links to continue.";
      mapNode.innerHTML = "<p>Map unavailable right now. The service-area links remain available.</p>";
    });
  };
  if (config.apiKey && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); start(); } }, { rootMargin: "300px" });
    observer.observe(locator);
  } else start();
}

const ASSESSED_MOVE_SCOPE = /interstate|office|commercial/i;

// Disable (never block submission) the small-truck choice while the move type is individually assessed.
function setupAssessedScopeGuard() {
  document.querySelectorAll('form[data-quote-form="quote"]').forEach((form) => {
    const scope = form.querySelector('[name="move_scope"]');
    if (!scope) return;
    const apply = () => {
      const assessed = ASSESSED_MOVE_SCOPE.test(scope.value);
      form.querySelectorAll('option[data-package="small"], input[type="radio"][name="crew_package"]').forEach((choice) => {
        if (choice.tagName === "INPUT" && !/^small truck/i.test(choice.value)) return;
        choice.disabled = assessed;
        if (!assessed) return;
        if (choice.tagName === "INPUT") choice.checked = false;
        else if (choice.selected) {
          choice.parentElement.value = "";
          choice.parentElement.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    };
    scope.addEventListener("change", apply);
    form.addEventListener("zq:move-scope-set", apply);
    apply();
  });
}

const PACKAGE_DISPLAY = {
  small: { truck: "Small truck", crew: "Crew confirmed with quote" },
  large2: { truck: "Large truck", crew: "2 movers" },
  large3: { truck: "Large truck", crew: "3 movers" },
};

const TRANSFER_EVENTS_KEY = "zq-transfer-events-v1";
const TRANSFER_EVENT_NAMES = ["zq_quote_estimate_transfer", "zq_quote_inventory_attached"];
const CALCULATOR_STORAGE_KEY = "zq-calculator-v2";

function readTransferEvents() {
  try {
    const events = JSON.parse(sessionStorage.getItem(TRANSFER_EVENTS_KEY) || "[]");
    return Array.isArray(events) ? events.filter((name) => TRANSFER_EVENT_NAMES.includes(name)).slice(-20) : [];
  } catch {
    return [];
  }
}

function queueTransferEvent(name) {
  const { ads, analytics } = trackingStorageConsent();
  try {
    if (!ads && !analytics) sessionStorage.removeItem(TRANSFER_EVENTS_KEY);
    else sessionStorage.setItem(TRANSFER_EVENTS_KEY, JSON.stringify([...readTransferEvents(), name].slice(-20)));
  } catch {
    // Optional analytics must not interrupt the quote handoff.
  }
}

function setupHeroEstimator() {
  const form = document.querySelector(".zq-hero-estimator");
  if (!form) return;

  const storage = window.sessionStorage;
  const scopeInputs = form.querySelectorAll('[name="hero_scope"]');
  const sizeBtns = form.querySelectorAll(".hero-size-btn");
  const pickupInput = document.getElementById("heroPickup");
  const dropoffInput = document.getElementById("heroDropoff");
  const priceDisplay = document.getElementById("heroEstPrice");
  const subDisplay = document.getElementById("heroEstSub");
  const labelDisplay = document.getElementById("heroEstLabel");
  const errorDisplay = document.getElementById("heroEstError");
  const truckInputs = document.querySelectorAll('#truck-selection [name="hero_truck"]');
  const crewSelect = document.getElementById("heroCrew");

  const render = () => {
    const draft = readDraft(storage);
    const assessed = draft.scope === "interstate" || draft.scope === "office";
    const selected = draft.package === "recommend" ? "" : draft.package;
    const suggested = recommendPackage({ volume: draft.inventory?.volume, sizeIndex: draft.sizeIndex, scope: draft.scope });
    const shown = selected || suggested;

    scopeInputs.forEach((input) => {
      input.checked = input.value === draft.scope;
      input.closest("label").classList.toggle("is-active", input.checked);
    });
    sizeBtns.forEach((button, index) => {
      const active = index === draft.sizeIndex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (pickupInput && pickupInput !== document.activeElement) pickupInput.value = draft.pickup;
    if (dropoffInput && dropoffInput !== document.activeElement) dropoffInput.value = draft.dropoff;
    truckInputs.forEach((input) => {
      input.disabled = assessed && input.value === "small";
      input.checked = Boolean(selected) && input.value === (selected === "small" ? "small" : "large");
      const row = input.closest(".hero-truck-grid");
      if ((input.checked || (assessed && !selected && !input.disabled)) && row && row.scrollWidth > row.clientWidth) {
        row.scrollLeft = input.value === "small" ? 0 : row.scrollWidth;
      }
    });
    if (crewSelect) {
      crewSelect.closest("label").hidden = selected === "small";
      crewSelect.value = selected === "large2" || selected === "large3" ? selected : "";
    }

    if (labelDisplay) labelDisplay.textContent = !selected && suggested ? "Suggested truck rate" : "Selected truck rate";
    if (draft.scope === "interstate") priceDisplay.textContent = "Route-specific quote required";
    else if (assessed) priceDisplay.textContent = "Written quote required";
    else if (shown) {
      // The GST-inclusive rate leads at full size; the ex-GST rate is smaller and labelled.
      const lines = priceLines(RATE_EX_GST_CENTS[shown]);
      priceDisplay.innerHTML = `${formatMoney(lines.inc)} / 30 min inc GST <small>(${formatMoney(lines.ex)} ex GST)</small>`;
    } else priceDisplay.textContent = "Choose a truck to see its rate";

    const minimumDisplay = document.getElementById("heroEstMinimum");
    if (minimumDisplay) {
      const estimate = assessed || !shown ? null : calculateMovingEstimate({
        requestedHours: minimumBookingHours,
        ratePerHalfHour: RATE_EX_GST_CENTS[shown],
      });
      minimumDisplay.hidden = !estimate;
      minimumDisplay.textContent = estimate ? `Minimum total charge: ${formatMoney(estimate.minimum.inc)} inc GST` : "";
    }
    if (subDisplay) {
      const pack = PACKAGE_DISPLAY[shown];
      const prefix = pack ? `${pack.truck} · ${pack.crew}. ` : "";
      subDisplay.textContent = `${prefix}${draft.scope === "interstate" ? "Route and load reviewed before confirmation." : "Duration and final quote confirmed after review."}`;
    }
    const recommendation = document.getElementById("heroTruckRecommendation");
    if (recommendation) {
      const pack = PACKAGE_DISPLAY[suggested];
      recommendation.textContent = pack
        ? `${pack.truck}, ${pack.crew.toLowerCase()} suggested. You choose the truck.`
        : "Pick a move size for a suggestion. You choose the truck.";
    }
  };

  const save = (patch) => {
    writeDraft(storage, patch);
    if (errorDisplay) errorDisplay.textContent = "";
    render();
  };

  const choosePackage = (key) => save({ package: key });
  truckInputs.forEach((input) => input.addEventListener("change", () => {
    const crew = crewSelect?.value;
    choosePackage(input.value === "small" ? "small" : crew || "large2");
  }));
  crewSelect?.addEventListener("change", () => choosePackage(crewSelect.value));
  scopeInputs.forEach((input) => input.addEventListener("change", () => {
    const scope = input.value;
    const current = readDraft(storage).package;
    // Assessed moves cannot keep the small truck, so the customer chooses again.
    save({ scope, ...(scope !== "local" && current === "small" ? { package: "" } : {}) });
    const places = {
      local: ["e.g. Norwood", "e.g. Henley Beach"],
      interstate: ["e.g. Adelaide, SA", "e.g. Melbourne VIC"],
      office: ["e.g. Adelaide CBD (building and level)", "e.g. Technology Park"],
    }[scope];
    if (pickupInput && dropoffInput) [pickupInput.placeholder, dropoffInput.placeholder] = places;
  }));
  pickupInput?.addEventListener("input", () => save({ pickup: pickupInput.value }));
  dropoffInput?.addEventListener("input", () => save({ dropoff: dropoffInput.value }));

  window.setHeroSize = (size) => save({ sizeIndex: Number(size) });

  window.transferHeroToQuote = () => {
    const draft = writeDraft(storage, { pickup: pickupInput?.value.trim() || "", dropoff: dropoffInput?.value.trim() || "" });
    const missing = [
      [!draft.scope, "move scope", scopeInputs[0]],
      [!draft.pickup, "pickup suburb", pickupInput],
      [!draft.dropoff, "drop-off destination", dropoffInput],
    ].filter(([isMissing]) => isMissing);
    if (missing.length) {
      if (errorDisplay) errorDisplay.textContent = `Confirm your ${missing.map(([, name]) => name).join(", ")} first.`;
      missing[0][2]?.focus();
      return;
    }
    queueTransferEvent("zq_quote_estimate_transfer");
    window.location.assign("/contact-us/#quote-form");
  };

  // Choices made before this script ran belong to the customer; keep them where nothing is saved yet.
  const saved = readDraft(storage);
  const truck = Array.from(truckInputs).find((input) => input.checked)?.value;
  const early = {
    scope: form.querySelector('[name="hero_scope"]:checked')?.value,
    package: truck === "small" ? "small" : truck ? crewSelect?.value || "large2" : "",
    pickup: pickupInput?.value.trim(),
    dropoff: dropoffInput?.value.trim(),
  };
  const unsaved = Object.entries(early).filter(([key, value]) => value && !saved[key]);
  if (unsaved.length) writeDraft(storage, Object.fromEntries(unsaved));

  window.addEventListener("pageshow", render);
  render();
}

// Share the road truck silhouette between the quote and the load preview.
function movingTruck(cargo) {
  return `<svg aria-hidden="true" focusable="false" viewBox="30 8 176 88" fill="var(--zq-navy-950)">
    <rect x="36" y="14" width="108" height="62" rx="6" fill="var(--zq-navy-800)" />
    ${cargo}
    <path class="zq-truck-cab" d="M148 32h30l22 24v20h-52z" />
    <path d="M154 38h22l13 15h-35z" />
    <circle cx="66" cy="78" r="12"/><circle cx="172" cy="78" r="12"/>
    <path d="M62 78h8m98 0h8" stroke="white" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

const INVENTORY_BLOCK = /\[Attached Inventory:[^\]]*\](?:\nSelected items:[^\n]*)?/s;
const LOCAL_CONTACT_SCOPES = ["house-removal", "apartment-removal", "furniture-removal"];

// The enquiry side of the shared draft: applies the customer's earlier choices to empty fields only.
function setupQuoteDraft() {
  const form = document.querySelector('form[data-quote-form="quote"]');
  const packageGroup = form?.querySelector(".quote-package-group");
  if (!packageGroup) return;

  const storage = readBrowserStorage("sessionStorage");
  const field = (name) => form.querySelector(`[name="${name}"]:not([type="radio"])`);
  const radios = Array.from(packageGroup.querySelectorAll('input[name="crew_package"]'));
  const selectedKey = () => radios.find((radio) => radio.checked)?.dataset.package || "";
  const scopeSelect = field("move_scope");
  const message = field("message");
  const officeTransfer = location.pathname === "/contact-us/" &&
    new URLSearchParams(location.search).get("planner") === "office";
  let reviewRequired = false;
  let reviewBlockedSubmit = false;

  const review = document.createElement("div");
  review.className = "quote-review";
  review.setAttribute("role", "status");
  review.hidden = true;
  packageGroup.appendChild(review);

  const banner = document.createElement("div");
  banner.className = "quote-inventory";
  banner.id = "attachedInventoryBanner";
  banner.hidden = true;
  banner.innerHTML = '<span id="attachedInventoryText"></span> <button type="button" class="attached-inventory-remove" aria-label="Remove attached inventory list">Remove</button>';
  // Attached inventory is announced at the top, not beside the truck choice further down.
  (form.querySelector(".quote-form-groups") || packageGroup).before(banner);

  const progress = document.createElement("div");
  progress.className = "quote-progress";
  progress.innerHTML = `<div class="quote-road">
    <progress max="1" value="0" aria-label="Required details completed"></progress>
    <div>${movingTruck('<text x="90" y="56" fill="var(--zq-lime)" text-anchor="middle" font-size="38" font-weight="800">ZQ</text>')}</div>
  </div><span></span>`;
  form.querySelector(".quote-form-intro")?.after(progress);

  const recommended = () => {
    const draft = readDraft(storage);
    const scope = scopeSelect?.value || "";
    return recommendPackage({
      volume: draft.inventory?.volume,
      sizeIndex: contactSizeIndex(field("move_size")?.value, draft.sizeIndex),
      scope: scope === "interstate-removal" ? "interstate" : scope === "office-relocation" ? "office" : "",
    });
  };

  const syncConditional = () => {
    const scope = scopeSelect?.value;
    const optional = {
      "furniture-removal": ["property_type", "move_size"],
      "packing-service": ["dropoff_suburb", "dropoff_access"],
    }[scope] || [];
    for (const name of ["property_type", "move_size", "dropoff_suburb", "dropoff_access"]) {
      const control = field(name);
      if (!control) continue;
      control.required = !optional.includes(name);
      const label = control.closest("label")?.querySelector("span");
      if (label) {
        label.dataset.label ||= label.textContent;
        label.textContent = control.required ? label.dataset.label : `${label.dataset.label} (optional)`;
      }
    }
  };

  const syncProgress = () => {
    const required = new Map();
    for (const control of form.elements) {
      if (!control.required || control.disabled || !control.name) continue;
      const done = control.type === "radio" ? selectedKey() !== "" : control.value.trim() !== "";
      required.set(control.name, done);
    }
    const done = Array.from(required.values()).filter(Boolean).length;
    const bar = progress.querySelector("progress");
    bar.max = required.size || 1;
    bar.value = done;
    progress.style.setProperty("--distance", `${100 * done / bar.max}%`);
    progress.querySelector("span").textContent = done === required.size
      ? reviewRequired ? "Confirm your truck and crew selection." : "All required details added. Ready to send."
      : `${done} of ${required.size} required details added. ${done === required.size - 1 ? "One to go." : ""}`;
  };

  const sync = () => {
    const draft = readDraft(storage);
    const inventory = draft.inventory;
    const selected = selectedKey();
    const suggestion = recommended();
    const outcome = packageReview({ selected, recommended: suggestion, reviewed: draft.reviewed });
    reviewRequired = outcome.conflict && draft.reviewed !== reviewToken(selected, suggestion);
    if (!reviewRequired && reviewBlockedSubmit) {
      setQuoteFormFeedback(form, "");
      reviewBlockedSubmit = false;
    }
    const radio = radios.find((candidate) => candidate.checked);
    const pack = PACKAGE_DISPLAY[selected];
    const scope = scopeSelect?.value || "";

    ensureHiddenField(form, "truck_preference", pack?.truck || "Please recommend");
    ensureHiddenField(form, "crew_request", pack?.crew || "Please recommend");
    ensureHiddenField(form, "published_rate", scope === "interstate-removal" ? "Route-specific quote required"
      : /office|packing/.test(scope) ? "Written quote required"
      : pack ? radio.value : "Quote required");
    ensureHiddenField(form, "recommended_package", PACKAGE_DISPLAY[suggestion]
      ? `${PACKAGE_DISPLAY[suggestion].truck}, ${PACKAGE_DISPLAY[suggestion].crew}`
      : "None");
    ensureHiddenField(form, "package_review", outcome.status || "Not applicable");
    ensureHiddenField(form, "attached_inventory", inventory ? `${inventory.volume.toFixed(1)} m³ (${inventory.truck})` : "");

    if (message) {
      const rest = message.value.replace(INVENTORY_BLOCK, "").trim();
      let block = "";
      if (inventory) {
        // The local estimate travels only with a confirmed local move and a package it was calculated for.
        const local = LOCAL_CONTACT_SCOPES.includes(scope) && (!pack || selected === inventory.estimatePackage);
        const estimate = local && inventory.estimate ? ` | ${inventory.estimate}` : "";
        block = `[Attached Inventory: ${inventory.volume.toFixed(1)} m³ | ${inventory.truck}${estimate} | Access: ${inventory.access} | Packing: ${inventory.packing}]\nSelected items: ${inventory.list}`;
      }
      const next = block && rest ? `${block}\n\n${rest}` : block || rest;
      if (next !== message.value.trim()) message.value = next;
    }

    banner.hidden = !inventory;
    banner.querySelector("span").textContent = inventory ? `Attached calculator load: ${inventory.volume.toFixed(1)} m³` : "";

    review.hidden = !outcome.conflict;
    const key = `${selected}:${suggestion}:${outcome.status}`;
    if (outcome.conflict && review.dataset.key !== key) {
      const suggested = PACKAGE_DISPLAY[suggestion];
      review.dataset.key = key;
      review.innerHTML = `<p><strong>Check your package.</strong> Your move details suggest a ${suggested.truck.toLowerCase()} (${suggested.crew.toLowerCase()}). You selected a ${pack.truck.toLowerCase()} (${pack.crew.toLowerCase()}). This is a suggestion only, not a guarantee of truck capacity.</p>
        ${draft.reviewed === reviewToken(selected, suggestion)
          ? "<p>Keeping your selection. We will confirm it with your quote.</p>"
          : '<button type="button" data-review="accept">Use the suggestion</button> <button type="button" data-review="keep">Keep my selection</button>'}`;
    }
    syncProgress();
  };

  let officeBriefStatus;
  let officeBriefApplied = false;
  const applyOfficeBrief = () => {
    if (!officeTransfer || officeBriefApplied || !message || !scopeSelect || !pendingBrief(storage, "office")) return;
    const result = scopeSelect.value === "office-relocation"
      ? consumeBrief(storage, "office", message.value, message.maxLength >= 0 ? message.maxLength : undefined)
      : { status: "scope" };
    if (result.status === "none") return;
    if (result.status === "added") {
      message.value = result.value;
      officeBriefApplied = true;
    }
    if (!officeBriefStatus) {
      officeBriefStatus = document.createElement('p');
      officeBriefStatus.className = 'form-note';
      officeBriefStatus.setAttribute('role', 'status');
      message.closest('label')?.after(officeBriefStatus);
    }
    officeBriefStatus.textContent = result.status === 'added' ? 'Office planner brief added to Additional Move Details. Review it before sending.'
      : result.status === 'scope' ? 'Your office planner brief is waiting. Choose Office Relocation to add it to this enquiry.'
      : 'The office planner brief did not fit without removing your notes. Your existing notes were kept.';
  };

  const apply = () => {
    const draft = readDraft(storage);
    const mapped = contactValues(draft);
    // An office scope can invalidate an existing truck selection. Leave an
    // established scope or package untouched until the customer changes it.
    const canFillOfficeScope = officeTransfer && !draft.scope && !draft.package && !selectedKey() &&
      pendingBrief(storage, "office");
    const values = {
      pickup_suburb: draft.pickup,
      dropoff_suburb: draft.dropoff,
      move_scope: mapped.move_scope || (canFillOfficeScope ? "office-relocation" : ""),
      move_size: mapped.move_size || draft.inventory?.moveSize || "",
    };
    for (const [name, value] of Object.entries(values)) {
      const control = field(name);
      if (control && value && !control.value) control.value = value;
    }
    const chosen = radios.find((radio) => radio.dataset.package === draft.package);
    if (chosen && !selectedKey()) chosen.checked = true;
    form.dispatchEvent(new Event("zq:move-scope-set"));
    syncConditional();
    sync();
    applyOfficeBrief();
  };

  form.addEventListener("input", (event) => {
    const name = event.target.name;
    if (name === "pickup_suburb") writeDraft(storage, { pickup: event.target.value });
    if (name === "dropoff_suburb") writeDraft(storage, { dropoff: event.target.value });
    syncProgress();
  });
  form.addEventListener("change", (event) => {
    if (event.target.name === "crew_package") writeDraft(storage, { package: selectedKey() });
    if (event.target.name === "move_scope") {
      const value = event.target.value;
      const scope = value === "interstate-removal" ? "interstate" : value === "office-relocation" ? "office" : LOCAL_CONTACT_SCOPES.includes(value) ? "local" : "";
      writeDraft(storage, { scope, ...(selectedKey() ? {} : { package: "" }) });
      syncConditional();
    }
    sync();
    if (event.target.name === "move_scope") applyOfficeBrief();
  });
  review.addEventListener("click", (event) => {
    const action = event.target.closest("[data-review]")?.dataset.review;
    if (!action) return;
    const suggestion = recommended();
    if (action === "accept") {
      const radio = radios.find((candidate) => candidate.dataset.package === suggestion);
      if (radio && !radio.disabled) {
        radio.checked = true;
        writeDraft(storage, { package: suggestion });
      }
    } else {
      writeDraft(storage, { reviewed: reviewToken(selectedKey(), suggestion) });
    }
    sync();
    radios.find((radio) => radio.checked)?.focus();
  });
  banner.querySelector("button").addEventListener("click", () => {
    writeDraft(storage, { inventory: null });
    sync();
  });
  form.addEventListener("submit", (event) => {
    sync();
    if (!reviewRequired) return;
    event.preventDefault();
    reviewBlockedSubmit = true;
    setQuoteFormFeedback(form, "Confirm your truck and crew selection before sending your request.", "error");
    review.querySelector("button")?.focus();
  }, true);
  window.addEventListener("pageshow", apply);
  apply();

  const flushTransferAnalytics = () => {
    if (!readTransferEvents().length) return;
    withAnalytics((analytics) => {
      const events = readTransferEvents();
      if (!events.length) return;
      sessionStorage.removeItem(TRANSFER_EVENTS_KEY);
      events.forEach((name) => analytics.trackQuoteDiagnostic(name));
    });
  };
  flushTransferAnalytics();
  window.addEventListener("pageshow", flushTransferAnalytics);

  // Arriving at the anchor puts the keyboard at the start of the form without moving the page again.
  // The form itself takes focus, so no field is changed by the first arrow key.
  const focusFirst = () => {
    if (location.hash !== "#quote-form") return;
    const active = document.activeElement;
    if (active === form || (active && active !== document.body && active !== document.documentElement && !active.matches("a"))) return;
    form.focus({ preventScroll: true });
  };
  window.addEventListener("hashchange", focusFirst);
  // The browser resets focus when it jumps to the anchor, so wait until the page has loaded.
  const focusAfterLoad = () => window.setTimeout(focusFirst);
  if (document.readyState === "complete") focusAfterLoad();
  else window.addEventListener("load", focusAfterLoad, { once: true });
}

const CALC_CATEGORIES = [
  { id: "living", name: "Living Room" },
  { id: "bedroom", name: "Bedrooms" },
  { id: "kitchen", name: "Kitchen" },
  { id: "dining", name: "Dining" },
  { id: "laundry", name: "Laundry" },
  { id: "garage", name: "Garage" },
  { id: "outdoor", name: "Outdoor" },
  { id: "boxes", name: "Boxes & Cartons" },
  { id: "specialty", name: "Specialty Items" },
];

const CALC_ITEMS = {
  // Living
  sofa_3s: { name: "3-Seater Lounge Sofa", m3: 2.2, cat: "living" },
  sofa_2s: { name: "2-Seater Loveseat", m3: 1.5, cat: "living" },
  armchair: { name: "Armchair / Recliner", m3: 0.8, cat: "living" },
  tv_large: { name: "Large TV (55\"–75\")", m3: 0.4, cat: "living" },
  tv_unit: { name: "Entertainment / TV Unit", m3: 0.9, cat: "living" },
  coffee_tab: { name: "Coffee Table", m3: 0.5, cat: "living" },
  bookcase: { name: "Bookcase / Display Cabinet", m3: 1.0, cat: "living" },
  // Bedroom
  bed_king: { name: "King Bed & Mattress", m3: 2.4, cat: "bedroom" },
  bed_queen: { name: "Queen Bed & Mattress", m3: 2.0, cat: "bedroom" },
  bed_single: { name: "Single Bed & Mattress", m3: 1.2, cat: "bedroom" },
  wardrobe: { name: "Wardrobe / Armoire", m3: 2.0, cat: "bedroom" },
  drawers: { name: "Chest of Drawers", m3: 1.0, cat: "bedroom" },
  bedside: { name: "Bedside Table", m3: 0.3, cat: "bedroom" },
  // Kitchen
  fridge_double: { name: "Double / French Door Fridge", m3: 1.8, cat: "kitchen" },
  fridge_single: { name: "Standard Fridge / Freezer", m3: 1.2, cat: "kitchen" },
  microwave: { name: "Microwave & Countertops", m3: 0.3, cat: "kitchen" },
  kitchen_island: { name: "Kitchen Trolley / Island", m3: 0.8, cat: "kitchen" },
  // Dining
  dining_table_6: { name: "Dining Table (6–8 Seater)", m3: 1.6, cat: "dining" },
  dining_table_4: { name: "Dining Table (4 Seater)", m3: 1.1, cat: "dining" },
  dining_chair: { name: "Dining Chair", m3: 0.25, cat: "dining" },
  buffet: { name: "Sideboard / Buffet", m3: 1.2, cat: "dining" },
  // Laundry
  washing_mach: { name: "Washing Machine", m3: 0.6, cat: "laundry" },
  dryer: { name: "Clothes Dryer", m3: 0.5, cat: "laundry" },
  ironing_board: { name: "Ironing Board & Hamper", m3: 0.2, cat: "laundry" },
  // Garage
  lawnmower: { name: "Lawn Mower", m3: 0.5, cat: "garage" },
  tool_chest: { name: "Tool Chest / Work Bench", m3: 1.0, cat: "garage" },
  bicycle: { name: "Bicycle / E-Bike", m3: 0.5, cat: "garage" },
  ladder: { name: "Ladder / Step Stool", m3: 0.4, cat: "garage" },
  storage_tub: { name: "Storage Tub / Plastic Tote", m3: 0.2, cat: "garage" },
  // Outdoor
  outdoor_setting: { name: "Outdoor Dining Table + Chairs", m3: 2.0, cat: "outdoor" },
  bbq: { name: "4-6 Burner BBQ", m3: 1.0, cat: "outdoor" },
  sun_lounge: { name: "Sun Lounge / Daybed", m3: 0.8, cat: "outdoor" },
  plant_pot: { name: "Large Planter / Pot", m3: 0.3, cat: "outdoor" },
  // Boxes
  box_standard: { name: "Standard Moving Carton (Tea Chest)", m3: 0.12, cat: "boxes" },
  box_book: { name: "Book / Heavy Carton", m3: 0.06, cat: "boxes" },
  box_portarobe: { name: "Port-A-Robe (Hanging Clothes)", m3: 0.4, cat: "boxes" },
  // Specialty
  upright_piano: { name: "Upright Piano", m3: 2.5, cat: "specialty" },
  pool_table: { name: "Slate Pool Table (7ft/8ft)", m3: 3.5, cat: "specialty" },
  safe_heavy: { name: "Heavy Safe (>100kg)", m3: 0.8, cat: "specialty" },
  gym_equipment: { name: "Treadmill / Exercise Bike", m3: 1.2, cat: "specialty" },
};

const CALC_PRESETS = {
  studio: {
    bed_queen: 1, sofa_2s: 1, tv_large: 1, tv_unit: 1, dining_table_4: 1,
    dining_chair: 2, fridge_single: 1, washing_mach: 1, box_standard: 15, box_book: 5,
  },
  "2bed": {
    bed_queen: 1, bed_single: 1, sofa_3s: 1, armchair: 1, tv_large: 1,
    tv_unit: 1, coffee_tab: 1, dining_table_4: 1, dining_chair: 4, fridge_single: 1,
    washing_mach: 1, dryer: 1, drawers: 1, bedside: 2, box_standard: 25, box_book: 10,
  },
  "3bed": {
    bed_king: 1, bed_queen: 1, bed_single: 1, sofa_3s: 1, sofa_2s: 1,
    armchair: 1, tv_large: 1, tv_unit: 1, coffee_tab: 1, bookcase: 1,
    dining_table_6: 1, dining_chair: 6, fridge_double: 1, washing_mach: 1,
    dryer: 1, drawers: 2, bedside: 4, outdoor_setting: 1, bbq: 1,
    box_standard: 35, box_book: 15, box_portarobe: 3,
  },
  "4bed": {
    bed_king: 1, bed_queen: 2, bed_single: 1, sofa_3s: 1, sofa_2s: 2,
    armchair: 2, tv_large: 2, tv_unit: 2, coffee_tab: 1, bookcase: 2,
    dining_table_6: 1, dining_chair: 8, fridge_double: 1, washing_mach: 1,
    dryer: 1, drawers: 3, bedside: 6, outdoor_setting: 1, bbq: 1,
    lawnmower: 1, tool_chest: 1, box_standard: 50, box_book: 25, box_portarobe: 5,
  },
  clear: {},
};

let calcQuantities = {};
let activeCalcCategory = "living";
let calcCurrentTotalM3 = 0;

const cargoShapes = {
  sofa: "M3 12V6Q3 4 6 4H18Q21 4 21 6V12M1 10H5V14H19V10H23V20H1ZM4 20V22M20 20V22",
  fridge: "M5 1H19V23H5ZM5 9H19M9 5V6M9 12V15",
  bed: "M1 20V6H5V12H22V20M1 17H22M6 9H10",
  box: "M2 4H22V22H2ZM10 4V10H14V4M6 18H10",
};

function setupLoadPreview(root) {
  const preview = document.createElement("div");
  preview.className = "calc-preview";
  preview.innerHTML = movingTruck(`
    <rect class="calc-load" x="40" y="18" width="100" height="54" rx="3" fill="var(--zq-sky)" />
    <g class="calc-cargo" fill="var(--zq-card)" stroke="var(--zq-navy-950)" stroke-width="2" stroke-linejoin="round" />
  `) + '<p role="status"></p>';
  root.querySelector(".calc-meter-box")?.prepend(preview);
  const cargo = preview.querySelector(".calc-cargo");
  const line = preview.querySelector("p");
  let lastLoad = "";
  return (volume, capacity, changedId) => {
    const ratio = volume / capacity;
    const message = !volume ? "One very empty truck. Tap a home size or open the item list to start."
      : ratio > 1 ? "Over capacity. A larger truck or a second trip may be needed."
      : ratio >= 0.8 ? "Nearly full. Time for furniture Tetris."
      : ratio >= 0.4 ? "Looking good. Room for a few more boxes."
      : "Plenty of room. Even for the mystery cables.";
    if (line.textContent !== message) line.textContent = message;
    root.classList.toggle("calc-empty", !volume);
    preview.querySelector(".calc-load").style.transform = `scaleX(${Math.min(1, ratio)})`;

    // Show a sample of eight pieces. The separate fill tracks the entire inventory.
    const ids = Object.keys(calcQuantities).filter(id => calcQuantities[id] > 0);
    if (ids.includes(changedId)) ids.unshift(...ids.splice(ids.indexOf(changedId), 1));
    const pieces = ids.slice(0, 8);
    for (const id of ids) {
      for (let i = 1; i < calcQuantities[id] && pieces.length < 8; i++) pieces.push(id);
    }
    const load = pieces.join(",");
    if (load === lastLoad && !changedId) return;
    lastLoad = load;
    cargo.replaceChildren(...pieces.map((id, index) => {
      const item = document.createElementNS("http://www.w3.org/2000/svg", "path");
      item.setAttribute("d", cargoShapes[id.split("_")[0]] || cargoShapes.box);
      item.setAttribute("transform", `translate(${42 + index % 4 * 24} ${46 - Math.floor(index / 4) * 25})`);
      return item;
    }));
  };
}

function setupInventoryCalculator() {
  const calcRoot = document.getElementById("calculator");
  if (!calcRoot) return;
  const renderLoad = setupLoadPreview(calcRoot);

  const tabsContainer = document.getElementById("calcCategoryTabs");
  const itemsContainer = document.getElementById("calcItemsGrid");

  const presetButtons = Array.from(calcRoot.querySelectorAll("[data-calc-preset]"));
  const accessSelect = document.getElementById("calcAccess");
  const packingSelect = document.getElementById("calcPacking");
  let displayedEstimate = null;
  let customerChanged = false;
  const storageKey = CALCULATOR_STORAGE_KEY;
  let activePreset = null;
  calcQuantities = {};
  try {
    // The previous key saved the illustrative 3 bed preset as if the customer had chosen it.
    sessionStorage.removeItem("zq-calculator-v1");
  } catch {}

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (saved?.quantities && typeof saved.quantities === "object") {
      calcQuantities = Object.fromEntries(Object.entries(saved.quantities).filter(([id, qty]) =>
        Object.hasOwn(CALC_ITEMS, id) && Number.isSafeInteger(qty) && qty > 0
      ));
      activePreset = Object.hasOwn(CALC_PRESETS, saved.preset) ? saved.preset : null;
      customerChanged = true;
      for (const [select, value] of [[accessSelect, saved.access], [packingSelect, saved.packing]]) {
        if (select && Array.from(select.options).some((option) => option.value === value)) select.value = value;
      }
    }
  } catch {
    // The calculator also works when session storage is unavailable.
  }

  const renderPresetState = () => {
    for (const button of presetButtons) {
      const selected = button.dataset.calcPreset !== "clear" && button.dataset.calcPreset === activePreset;
      button.classList.toggle("is-active", selected);
      if (button.dataset.calcPreset !== "clear") button.setAttribute("aria-pressed", String(selected));
    }
  };

  const renderTabs = () => {
    if (!tabsContainer) return;
    tabsContainer.innerHTML = CALC_CATEGORIES.map(
      (c) => `<button type="button" data-calc-cat="${c.id}" class="calc-cat-btn ${c.id === activeCalcCategory ? "is-active" : ""}" aria-pressed="${c.id === activeCalcCategory}">${c.name}</button>`
    ).join("");
  };

  const renderItems = () => {
    if (!itemsContainer) return;
    const catItems = Object.entries(CALC_ITEMS).filter(([_, item]) => item.cat === activeCalcCategory);
    itemsContainer.innerHTML = catItems.map(([id, item]) => {
      const qty = calcQuantities[id] || 0;
      return `
        <div class="calc-item-row" data-item-id="${id}">
          <div class="calc-item-meta">
            <span class="calc-item-name">${item.name}</span>
            <span class="calc-item-volume">${item.m3} m³</span>
          </div>
          <div class="calc-stepper" role="group" aria-label="${item.name} quantity">
            <button type="button" data-calc-delta="-1" class="calc-step-btn" aria-label="Decrease ${item.name}">&minus;</button>
            <span class="calc-step-val" id="qty-${id}">${qty}</span>
            <button type="button" data-calc-delta="1" class="calc-step-btn" aria-label="Increase ${item.name}">&#43;</button>
          </div>
        </div>
      `;
    }).join("");
  };

  window.switchCalcCategory = (catId) => {
    activeCalcCategory = catId;
    tabsContainer?.querySelectorAll("[data-calc-cat]").forEach((button) => {
      const selected = button.dataset.calcCat === catId;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    renderItems();
  };

  window.adjustItem = (itemId, delta) => {
    calcQuantities[itemId] = Math.max(0, (calcQuantities[itemId] || 0) + delta);
    activePreset = null;
    customerChanged = true;
    renderPresetState();
    const qtySpan = document.getElementById(`qty-${itemId}`);
    if (qtySpan) qtySpan.textContent = calcQuantities[itemId];
    window.recalculateVolume(itemId);
  };

  window.applyPreset = (presetKey) => {
    if (!Object.hasOwn(CALC_PRESETS, presetKey)) return;
    activePreset = presetKey;
    customerChanged = true;
    calcQuantities = { ...CALC_PRESETS[presetKey] };
    if (presetKey === "clear") {
      if (accessSelect) accessSelect.selectedIndex = 0;
      if (packingSelect) packingSelect.selectedIndex = 0;
    }
    renderPresetState();
    renderItems();
    window.recalculateVolume();
  };

  window.recalculateVolume = (changedId) => {
    const totalM3 = Object.entries(calcQuantities).reduce((acc, [id, qty]) => acc + (qty * (CALC_ITEMS[id]?.m3 || 0)), 0);
    const totalItems = Object.values(calcQuantities).reduce((acc, qty) => acc + qty, 0);
    calcCurrentTotalM3 = totalM3;

    // The shared hourly estimate applies the moving minimum and one call-out before GST.
    const accessVal = accessSelect?.value || "easy";
    try {
      if (customerChanged) sessionStorage.setItem(storageKey, JSON.stringify({
        quantities: calcQuantities, preset: activePreset, access: accessVal, packing: packingSelect?.value,
      }));
    } catch {
      // A storage restriction must not interrupt the estimate.
    }
    const estimate = calculatorEstimate({ totalM3, access: accessVal, ratesExCents: RATE_EX_GST_CENTS });
    displayedEstimate = estimate;
    const truckName = estimate ? estimate.truckName : "Select items to calculate";
    const truckCapacity = estimate ? estimate.truckCapacity : 20;
    const fillPct = estimate ? estimate.fillPct : 0;
    const amountRange = (key) => estimate.low[key] === estimate.high[key]
      ? formatMoney(estimate.low[key])
      : `${formatMoney(estimate.low[key])} – ${formatMoney(estimate.high[key])}`;
    const hoursRange = (min, max) => min === max ? `${min} hours` : `${min} – ${max} hours`;

    const totalM3Node = document.getElementById("calcTotalM3");
    if (totalM3Node) totalM3Node.textContent = totalM3.toFixed(1);

    const btnM3Span = document.getElementById("btnM3Span");
    if (btnM3Span) btnM3Span.textContent = totalM3.toFixed(1);
    const attachInventory = document.getElementById("calcAttachInventory");
    const attachEmpty = document.getElementById("calcAttachEmpty");
    if (attachInventory) attachInventory.hidden = totalItems === 0;
    if (attachEmpty) attachEmpty.hidden = totalItems > 0;

    const interstateM3Text = document.getElementById("calcInterstateM3Text");
    if (interstateM3Text) interstateM3Text.textContent = `this ${totalM3.toFixed(1)} m³ load`;

    const itemCountBadge = document.getElementById("calcItemCountBadge");
    if (itemCountBadge) itemCountBadge.textContent = `${totalItems} Item${totalItems === 1 ? "" : "s"} Selected`;

    const truckNameNode = document.getElementById("calcTruckName");
    if (truckNameNode) truckNameNode.textContent = truckName;

    const fillPctNode = document.getElementById("calcTruckFillPct");
    if (fillPctNode) fillPctNode.textContent = `${fillPct}% of ${truckCapacity} m³ Truck`;

    const fillBarNode = document.getElementById("calcTruckFillBar");
    if (fillBarNode) {
      fillBarNode.style.width = "100%";
      fillBarNode.style.transform = `scaleX(${Math.min(1, totalM3 / truckCapacity)})`;
    }
    renderLoad(totalM3, truckCapacity, typeof changedId === "string" ? changedId : null);

    const estHoursNode = document.getElementById("calcEstHours");
    if (estHoursNode) estHoursNode.textContent = estimate ? hoursRange(estimate.minHours, estimate.maxHours) : "—";

    const billableHoursNode = document.getElementById("calcBillableHours");
    if (billableHoursNode) billableHoursNode.textContent = estimate ? hoursRange(estimate.billedMinHours, estimate.billedMaxHours) : "—";

    const hourlyRateNode = document.getElementById("calcHourlyRate");
    if (hourlyRateNode) hourlyRateNode.textContent = estimate ? incExPhrase(estimate.hourly, "per hour") : "—";

    const callOutNode = document.getElementById("calcCallOut");
    if (callOutNode) callOutNode.textContent = estimate ? `${callOutHours} hour · ${formatMoney(estimate.callOut.inc)} inc GST (${formatMoney(estimate.callOut.ex)} ex GST)` : "—";

    const exNode = document.getElementById("calcSubtotalExGst");
    if (exNode) exNode.textContent = estimate ? amountRange("ex") : "—";

    const gstNode = document.getElementById("calcGstAmount");
    if (gstNode) gstNode.textContent = estimate ? amountRange("gst") : "—";

    const minimumNode = document.getElementById("calcMinimumCharge");
    if (minimumNode) minimumNode.textContent = estimate ? `${formatMoney(estimate.minimum.inc)} inc GST` : "—";

    const totalCostNode = document.getElementById("calcTotalCostRange");
    if (totalCostNode) totalCostNode.innerHTML = estimate ? `${amountRange("inc")} <small>inc GST</small>` : "—";
  };

  window.sendCalculatorToForm = () => {
    const totalItems = Object.values(calcQuantities).reduce((acc, qty) => acc + qty, 0);
    if (totalItems === 0) return;

    const list = Object.entries(calcQuantities)
      .filter(([_, q]) => q > 0)
      .map(([id, q]) => `${CALC_ITEMS[id]?.name || id}: ${q}`)
      .join(", ");
    const optionText = (select, fallback) => select?.options[select.selectedIndex]?.text || fallback;
    const readLine = (id) => document.getElementById(id)?.textContent?.replace(/\s+/g, " ").trim() || "";
    const truck = document.getElementById("calcTruckName")?.textContent || "Truck";
    const estimate = displayedEstimate
      ? `Local estimate (not a quote): ${readLine("calcEstHours")} moving, ${readLine("calcBillableHours")} billable moving time · Hourly rate ${readLine("calcHourlyRate")} · Call-out ${readLine("calcCallOut")} · Ex GST ${readLine("calcSubtotalExGst")} · GST ${readLine("calcGstAmount")} · Total ${readLine("calcTotalCostRange")}`
      : "";

    writeDraft(window.sessionStorage, {
      inventory: {
        volume: Number(calcCurrentTotalM3.toFixed(1)),
        truck,
        list,
        access: optionText(accessSelect, "Standard"),
        packing: optionText(packingSelect, "Self-Packed"),
        estimate,
        estimatePackage: displayedEstimate?.packageKey || "",
        moveSize: { "2bed": "2-bedroom", "3bed": "3-bedroom", "4bed": "4-plus-bedroom" }[activePreset] || "",
      },
    });
    queueTransferEvent("zq_quote_inventory_attached");
    window.location.assign("/contact-us/#quote-form");
  };

  calcRoot.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-calc-preset")) window.applyPreset(button.dataset.calcPreset);
    if (button.hasAttribute("data-calc-cat")) window.switchCalcCategory(button.dataset.calcCat);
    if (button.hasAttribute("data-calc-delta")) {
      window.adjustItem(button.closest("[data-item-id]").dataset.itemId, Number(button.dataset.calcDelta));
    }
    if (button.classList.contains("calc-attach-btn")) window.sendCalculatorToForm();
  });
  for (const select of [accessSelect, packingSelect]) {
    select?.addEventListener("change", window.recalculateVolume);
  }

  renderTabs();
  renderItems();
  renderPresetState();
  window.recalculateVolume();
}

function setupSuburbsExplorer() {
  const grid = document.getElementById("suburbsGrid");
  if (!grid) return;

  const SUBURB_DATA = [
    { name: "Adelaide CBD", region: "cbd", postcode: "5000", features: "Loading docks, lift booking coordination, clearway permits", truckFit: "Medium Pantech / CBD clearance", url: "/removalists-adelaide-cbd/" },
    { name: "North Adelaide", region: "cbd", postcode: "5006", features: "Narrow heritage lanes, cottage access, leafy street parking", truckFit: "4.5T – 6T Agile Truck", url: "/removalists-adelaide-cbd/" },
    { name: "Glenelg", region: "coastal", postcode: "5045", features: "Beachfront apartments, balcony drops, underground docks", truckFit: "Pantech with tail-lift", url: "/removalists-glenelg/" },
    { name: "Brighton", region: "coastal", postcode: "5048", features: "Esplanade properties, coastal sands protection, tight carports", truckFit: "Standard 8T Pantech", url: "/removalists-brighton/" },
    { name: "Norwood", region: "east", postcode: "5067", features: "Victorian villas, bluestone cottages, tight side-access", truckFit: "Agile 6T Pantech", url: "/removalists-norwood/" },
    { name: "Burnside", region: "east", postcode: "5066", features: "Sprawling family homes, long driveways, high-value antiques", truckFit: "10T Heavy Pantech", url: "/removalists-burnside/" },
    { name: "Stirling", region: "hills", postcode: "5152", features: "Steep terrain, tree canopies, winding access driveways", truckFit: "Low-clearance 6T Truck", url: "/removalists-adelaide-hills/" },
    { name: "Mount Barker", region: "hills", postcode: "5251", features: "New residential estates, acreage moves, freeway transit", truckFit: "Large 10-12T Pantech", url: "/removalists-mount-barker/" },
    { name: "Mawson Lakes", region: "north-south", postcode: "5095", features: "Multi-storey townhomes, narrow stairwells, modern estates", truckFit: "8T Pantech + 2 Men", url: "/removalists-mawson-lakes/" },
    { name: "Marion", region: "north-south", postcode: "5043", features: "Suburban family blocks, garage clearances, southern corridor", truckFit: "8T – 10T Pantech", url: "/removalists-marion/" }
  ];

  const renderCards = (regionFilter = "all") => {
    grid.innerHTML = SUBURB_DATA
      .filter((s) => regionFilter === "all" || s.region === regionFilter)
      .map((s) => `
        <article class="zq-suburb-card" data-region="${s.region}">
          <div class="suburb-card-head">
            <h3>${s.name} <small class="text-subtle">SA ${s.postcode}</small></h3>
            <span class="suburb-badge">${s.truckFit}</span>
          </div>
          <p class="suburb-features">${s.features}</p>
          <div class="suburb-card-actions">
            <button type="button" onclick="window.prefillSuburb?.('${s.name}')" class="suburb-prefill-btn">Select for Quote</button>
            <a href="${s.url}" class="suburb-link">Area Details &rarr;</a>
          </div>
        </article>
      `).join("");
  };

  window.filterSuburbs = (region, btn) => {
    const tabs = document.querySelectorAll(".suburb-tab");
    tabs.forEach((tab) => {
      tab.classList.remove("is-active");
      tab.setAttribute("aria-pressed", "false");
    });
    if (btn) {
      btn.classList.add("is-active");
    } else {
      const match = Array.from(tabs).find((t) => t.dataset.region === region);
      if (match) match.classList.add("is-active");
    }
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.classList.contains("is-active"))));
    renderCards(region);
  };

  window.prefillSuburb = (suburbName) => {
    writeDraft(window.sessionStorage, { pickup: suburbName });
    window.location.assign("/contact-us/#quote-form");
  };

  window.filterSuburbs("all");
}

function setupInterstateMatrix() {
  const panel = document.getElementById("routeDetailPanel");
  if (!panel) return;

  const ROUTES = {
    mel: {
      title: "Adelaide ↔ Melbourne Relocations",
      dest: "Melbourne VIC",
      distance: "725 km via Dukes Hwy & Western Hwy",
      transit: "1–2 Days Direct / 2–4 Days Backload",
      departures: "Dates confirmed when your quote is prepared",
      features: [
        "Direct or shared-load options discussed at quote",
        "Furniture protected with blankets and wrap",
        "Inventory reviewed with you before confirmation",
        "Inner-city Melbourne high-rise and apartment lift coordination"
      ]
    },
    syd: {
      title: "Adelaide ↔ Sydney Relocations",
      dest: "Sydney NSW",
      distance: "1,375 km via Sturt Hwy & Hume Hwy",
      transit: "2–3 Days Direct / 3–5 Days Backload",
      departures: "Dates confirmed when your quote is prepared",
      features: [
        "Door-to-door transit between Adelaide and Greater Sydney",
        "Tail-lift pantechs suitable for residential & commercial loads",
        "Items wrapped and strapped for the journey",
        "Flexible delivery scheduling aligned with lease or settlement dates"
      ]
    },
    per: {
      title: "Adelaide ↔ Perth Relocations",
      dest: "Perth WA",
      distance: "2,700 km via Eyre Hwy (Nullarbor Corridor)",
      transit: "4–6 Days Direct / 5–8 Days Shared",
      departures: "Dates confirmed when your quote is prepared",
      features: [
        "Long-distance route planning across the Nullarbor",
        "Vehicle and load options reviewed for the distance",
        "Interstate border requirements raised during planning",
        "Heavy furniture wrapped and strapped for transit"
      ]
    },
    bne: {
      title: "Adelaide ↔ Brisbane & Gold Coast",
      dest: "Brisbane QLD",
      distance: "2,000 km via Newell Hwy Corridor",
      transit: "3–4 Days Direct / 4–6 Days Backload",
      departures: "Dates confirmed when your quote is prepared",
      features: [
        "Direct connection to Brisbane, Gold Coast & Sunshine Coast",
        "Storage assistance can be discussed as part of the plan",
        "Heavy appliances and fragile goods handled with care",
        "Loading inventory prepared for the move"
      ]
    },
    cbr: {
      title: "Adelaide ↔ Canberra Relocations",
      dest: "Canberra ACT",
      distance: "1,160 km via Sturt Hwy & Barton Hwy",
      transit: "2 Days Direct / 3–4 Days Backload",
      departures: "Dates confirmed when your quote is prepared",
      features: [
        "Corporate, government and family relocations catered",
        "Delicate and valuable items handled with care",
        "Flexible delivery scheduling aligned with ACT leasing cycles",
        "Packing and unpacking help can be included in scope"
      ]
    }
  };

  const renderRoute = (routeKey) => {
    const r = ROUTES[routeKey] || ROUTES.mel;
    panel.innerHTML = `
      <div class="route-panel-grid">
        <div class="route-info-col">
          <span class="route-tag">Interstate route</span>
          <h3>${r.title}</h3>
          <div class="route-metrics-grid">
            <div class="route-metric-card">
              <span class="metric-label">Transit Distance</span>
              <strong>${r.distance}</strong>
            </div>
            <div class="route-metric-card">
              <span class="metric-label">Indicative transit</span>
              <strong>${r.transit}</strong>
            </div>
            <div class="route-metric-card">
              <span class="metric-label">Scheduling</span>
              <strong>${r.departures}</strong>
            </div>
          </div>
          <div class="route-actions-row">
            <button type="button" onclick="window.bookInterstateRoute?.('${r.dest}')" class="zq-v2-button zq-v2-button-primary">
              <span>Request Quote for ${r.dest}</span>
              <svg aria-hidden="true"><use href="#zq-i-arrow" /></svg>
            </button>
            <a href="/interstate-removals-adelaide/" class="zq-v2-button zq-v2-button-ghost">View All Routes</a>
          </div>
        </div>
        <div class="route-features-col">
          <h4>What we plan with you</h4>
          <ul class="route-features-list">
            ${r.features.map((f) => `<li><svg aria-hidden="true"><use href="#zq-i-check" /></svg> <span>${f}</span></li>`).join("")}
          </ul>
        </div>
      </div>
    `;
  };

  window.selectInterstateRoute = (routeKey, btn) => {
    const tabs = document.querySelectorAll(".route-tab");
    tabs.forEach((tab) => {
      tab.classList.remove("is-active");
      tab.setAttribute("aria-pressed", "false");
    });
    if (btn) {
      btn.classList.add("is-active");
    } else {
      const match = document.getElementById(`route-tab-${routeKey}`);
      if (match) match.classList.add("is-active");
    }
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.classList.contains("is-active"))));
    renderRoute(routeKey);
  };

  window.bookInterstateRoute = (destName) => {
    writeDraft(window.sessionStorage, { scope: "interstate", pickup: "Adelaide SA", dropoff: destName });
    window.location.assign("/contact-us/#quote-form");
  };

  window.selectInterstateRoute("mel");
}

setCurrentYear();
window.addEventListener("zq:consent-updated", () => {
  captureAttributionLite();
  syncQuoteFormHiddenFields();
});
scheduleAnalyticsInit();
setQuoteDateMinimum();
setupHeaderDetails(siteHeader, trackMobileMenuOpen);
setupFooterNavigation();
setupPhoneFolds();
setupQuoteSteps();
setupMoveJourney();
setupFormState();
setupQuoteFormStepAccessibility();
syncQuoteFormHiddenFields();
setupQuoteForms();
setupLocalFormPreview();
setupHeaderState();
setupStickyCta();
setupConversionTracking();

function runWhenIdleFast(callback, timeout = 1200) {
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(callback, { timeout });
  } else if (typeof setTimeout === "function") {
    setTimeout(callback, 20);
  } else if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
    window.setTimeout(callback, 20);
  } else {
    callback();
  }
}

// Enquiry controls start at once: idle time can come after the customer has already chosen something.
setupHeroEstimator();
setupAssessedScopeGuard();
setupQuoteDraft();
setupInventoryCalculator();
setupSuburbsExplorer();
setupInterstateMatrix();

runWhenIdleFast(() => {
  setupRevealAnimations();
  setupInteractiveSpotlights();
  setupAnimatedCounters();
  setupServiceAreaLocator();
  setupFooterSocialLinks();
});
