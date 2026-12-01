import { calculatorEstimate, formatMoney, incExPhrase, priceLines } from "./site-src/data/pricing-math.mjs";

// Ex-GST cents per 30 minutes, injected at build time from site-src/data/business.mjs (see scripts/build-site.mjs).
const RATE_EX_GST_CENTS = __ZQ_RATE_EX_GST_CENTS__;
// "<inc> / 30 min inc GST (<ex> ex GST)": the GST-inclusive rate leads, the ex-GST rate follows, labelled.
const packageRateText = (key) => incExPhrase(priceLines(RATE_EX_GST_CENTS[key]), "/ 30 min");
// Observed Ads conversion requests started 0.16-1s after an accepted submission.
const CONVERSION_HOLD_MS = 1500;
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

function attributionStorageAllowed() {
  const win = typeof window === "undefined" ? null : window;
  let ads = "denied", analytics = "denied";
  for (const entry of win?.dataLayer || []) {
    if (entry?.[0] !== "consent" || !["default", "update"].includes(entry[1])) continue;
    if (entry[2]?.ad_storage) ads = entry[2].ad_storage;
    if (entry[2]?.analytics_storage) analytics = entry[2].analytics_storage;
  }
  return ads === "granted" && analytics === "granted";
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
  runWhenIdle(() => withAnalytics((analytics) => analytics.initAnalytics()), 1500);
}

function trackWhatsAppClick(...args) { withAnalytics((analytics) => analytics.trackWhatsAppClick(...args)); }
function trackCallClick(...args) { withAnalytics((analytics) => analytics.trackCallClick(...args)); }
function trackEmailClick(...args) { withAnalytics((analytics) => analytics.trackEmailClick(...args)); }
function trackQuoteDiagnostic(...args) { withAnalytics((analytics) => analytics.trackQuoteDiagnostic(...args)); }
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
const headerDetails = Array.from(siteHeader?.querySelectorAll("details") ?? []);
const forms = Array.from(document.querySelectorAll("form"));
const quoteForms = Array.from(
  document.querySelectorAll('form[data-quote-form="quote"]'),
);
const quoteDateFields = Array.from(
  document.querySelectorAll('input[type="date"][name*="date"]'),
);
const SOCIAL_PROFILES = {
  facebook: "",
  instagram: "",
  linkedin: "",
  youtube: "",
};

function closeDetails(detailsList, keepOpen = null) {
  detailsList.forEach((details) => {
    if (details !== keepOpen && details.open) {
      details.open = false;
      details.querySelector("summary")?.setAttribute("aria-expanded", "false");
    }
  });
}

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

function setupFooterNavigation() {
  const navigation = document.querySelector(".footer-navigation");
  if (!navigation) return;
  const desktop = window.matchMedia("(min-width: 768px)");
  const sync = () => { navigation.open = desktop.matches; };
  sync();
  desktop.addEventListener("change", sync);
}

function setupHeaderDetails() {
  if (!siteHeader || headerDetails.length === 0) {
    return;
  }

  const mobileRoot = siteHeader.querySelector(".mobile-nav > details");
  const mobileTrigger = mobileRoot?.querySelector("summary");
  const desktop = window.matchMedia("(min-width: 1101px)");
  let wasDesktop = desktop.matches;
  let background = [];

  function syncMobileMenu() {
    const open = mobileRoot?.open && !desktop.matches;
    document.body.classList.toggle("menu-open", Boolean(open));
    if (open) {
      siteHeader.style.setProperty("--zq-menu-offset", `${Math.max(0, siteHeader.getBoundingClientRect().bottom)}px`);
    }
    if (open && background.length === 0) {
      background = Array.from(document.body.children).filter((element) =>
        element instanceof HTMLElement && element !== siteHeader && !element.inert &&
        !element.matches("script, style, link, template")
      );
      background.forEach((element) => { element.inert = true; });
      trackMobileMenuOpen();
    } else if (!open) {
      background.forEach((element) => { element.inert = false; });
      background = [];
    }
  }

  headerDetails.forEach((details) => {
    const summary = details.querySelector("summary");
    summary?.setAttribute("aria-expanded", String(details.open));
    details.addEventListener("toggle", () => {
      summary?.setAttribute("aria-expanded", String(details.open));
      if (details.open) closeDetails(headerDetails, details);
      syncMobileMenu();
    });
  });

  siteHeader.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    const current = headerDetails.find((details) => details.open);
    closeDetails(headerDetails);
    syncMobileMenu();
    // Keep a meaningful focus target when following a same-page menu link.
    if (current && link.origin === location.origin && link.pathname === location.pathname && link.hash) {
      const target = document.getElementById(link.hash.slice(1));
      if (target) {
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }
  });

  document.addEventListener("click", (event) => {
    if (!siteHeader.contains(event.target)) closeDetails(headerDetails);
  });

  siteHeader.addEventListener("focusout", (event) => {
    const desktopGroup = event.target.closest(".desktop-nav > details[open]");
    if (desktopGroup && !desktopGroup.contains(event.relatedTarget)) desktopGroup.open = false;
  });

  window.addEventListener("keydown", (event) => {
    const opened = headerDetails.find((details) => details.open);
    if (!opened) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeDetails(headerDetails);
      syncMobileMenu();
      opened.querySelector("summary")?.focus();
    }
    if (event.key === "Tab" && opened === mobileRoot) {
      const last = Array.from(mobileRoot.querySelectorAll(".mobile-nav-panel a")).at(-1);
      if (event.shiftKey && document.activeElement === mobileTrigger) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        mobileTrigger?.focus();
      }
    }
  });

  const syncBreakpoint = () => {
    if (desktop.matches !== wasDesktop) {
      closeDetails(headerDetails);
      wasDesktop = desktop.matches;
    }
    syncMobileMenu();
  };
  desktop.addEventListener("change", syncBreakpoint);
  window.addEventListener("resize", syncBreakpoint, { passive: true });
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

  document.addEventListener("focusin", (event) => {
    const form = event.target?.closest?.('form[data-quote-form="quote"]');
    if (!form || trackedForms.has(form)) {
      return;
    }

    trackedForms.add(form);
    const formName = form.getAttribute("data-form-name") || form.id || "quote_form";
    const storageKey = `${formStartStoragePrefix}${window.location.pathname}:${formName}`;
    if (window.sessionStorage?.getItem(storageKey) === "1") {
      return;
    }
    window.sessionStorage?.setItem(storageKey, "1");
    trackFormStart(formName);
  });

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

    if (/^https:\/\/(?:wa\.me\/|(?:api|web)\.whatsapp\.com\/send(?:[?\/]|$))/i.test(href)) {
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

    if (!href.includes("#quote-form") && href !== "#premium-quote" && href !== "/contact-us/") {
      return;
    }

    const location = inferClickLocation(anchor);
    if (anchor.closest("#sticky-cta")) {
      trackStickyCtaClick(location);
    } else {
      trackQuoteClick(location);
    }

    if (isPriceContextPage()) {
      trackPricePageCTA(window.location.pathname);
    } else if (isSuburbContextPage()) {
      trackSuburbCTA(window.location.pathname);
    } else if (isServiceContextPage()) {
      trackServiceCTA(window.location.pathname);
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

    let confirmedUntil = 0;
    form.addEventListener("submit", async (event) => {
      // The browser dispatches submit only after its native required/type validation passes.
      event.preventDefault();
      if (Date.now() < confirmedUntil) return;
      setQuoteFormFeedback(form, "Sending your quote request…");

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      // Web3Forms recommends omitting the HTML redirect field for JSON requests. Keep it in the
      // markup for the no-JavaScript POST fallback; this path redirects only after provider success.
      delete payload.redirect;

      let result;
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
        trackQuoteDiagnostic("zq_quote_submission_error", "web3forms_rejected_or_unavailable");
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
      const sourceForm = form.getAttribute("data-form-name") || form.id || "quote_form";
      try {
        const analytics = await loadAnalyticsModule();
        if (analytics.trackFormSuccess(sourceForm, submissionId) && analytics.conversionHoldRequired()) {
          // The Ads tag sends its request after the data layer callback, so leaving on that callback cancels it.
          setQuoteFormFeedback(form, "Request received. Opening your confirmation page…", "success");
          await new Promise((resolve) => window.setTimeout(resolve, CONVERSION_HOLD_MS));
        }
      } catch {
        // A provider-confirmed submission must still reach its confirmation page if analytics is blocked.
      }

      window.location.assign("/thank-you/");
    });
  });

  window.addEventListener("pageshow", () => {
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

function setupStickyCta() {
  const stickyCta = document.getElementById("sticky-cta");
  if (!stickyCta) {
    return;
  }

  const formObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle("is-near-viewport", entry.isIntersecting));
    stickyCta.classList.toggle("is-form-near", Boolean(document.querySelector('[data-quote-form].is-near-viewport')));
  });
  document.querySelectorAll('[data-quote-form] button[type="submit"]').forEach((submit) => {
    const form = submit.closest("[data-quote-form]");
    if (form) formObserver.observe(form);
  });

  const syncState = () => {
    stickyCta.classList.toggle("is-visible", window.scrollY > 500);
  };

  syncState();
  window.addEventListener("scroll", syncState, { passive: true });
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

function setupHeroEstimator() {
  const form = document.querySelector(".zq-hero-estimator");
  if (!form) return;

  const scopeTabs = form.querySelectorAll(".hero-scope-tab");
  const sizeBtns = form.querySelectorAll(".hero-size-btn");
  const pickupInput = document.getElementById("heroPickup");
  const dropoffInput = document.getElementById("heroDropoff");
  const priceDisplay = document.getElementById("heroEstPrice");
  const subDisplay = document.getElementById("heroEstSub");
  const labelDisplay = document.getElementById("heroEstLabel");

  let currentScope = "local";
  let currentSizeIndex = 1;
  let selectedPackage = "large2";
  let manualTruck = false;
  let preferredLargePackage = "large2";
  const truckInputs = document.querySelectorAll('#truck-selection [name="hero_truck"]');
  const crewSelect = document.getElementById("heroCrew");
  const quotePackage = document.getElementById("quoteTruckPackage");
  const quoteForm = quotePackage?.form;
  const PACKAGES = {
    small: { truck: "Small truck", crew: "Confirmed with quote", rate: packageRateText("small") },
    large2: { truck: "Large truck", crew: "2 movers", rate: packageRateText("large2") },
    large3: { truck: "Large truck", crew: "3 movers", rate: packageRateText("large3") },
  };

  const SIZES = [
    { label: "Two bedrooms", recommended: "small" },
    { label: "Three bedrooms", recommended: "large2" },
    { label: "Four or more bedrooms", recommended: "large3" },
    { label: "Furniture or selected items", recommended: "small" },
  ];

  const syncQuotePackage = () => {
    if (!quoteForm) return;
    const key = quotePackage.selectedOptions[0]?.dataset.package;
    const pack = PACKAGES[key];
    const interstate = quoteForm.elements.move_scope.value === "Interstate move";
    ensureHiddenField(quoteForm, "truck_preference", pack?.truck || "Please recommend");
    ensureHiddenField(quoteForm, "crew_request", pack?.crew || "Please recommend");
    ensureHiddenField(quoteForm, "published_rate", pack ? (interstate ? "Route-specific quote required" : pack.rate) : "Quote required");
  };

  const updateEstimates = () => {
    if (!priceDisplay) return;
    const assessedScope = currentScope !== "local";
    truckInputs.forEach((input) => { if (input.value === "small") input.disabled = assessedScope; });
    if (assessedScope && selectedPackage === "small") selectedPackage = preferredLargePackage;
    const pack = PACKAGES[selectedPackage];
    const interstate = currentScope === "interstate";
    if (labelDisplay) labelDisplay.textContent = interstate ? "Interstate truck preference" : "Selected truck rate";
    if (interstate) {
      priceDisplay.textContent = "Route-specific quote required";
    } else {
      // The GST-inclusive rate leads at full size; the ex-GST rate is smaller and labelled.
      const lines = priceLines(RATE_EX_GST_CENTS[selectedPackage]);
      priceDisplay.innerHTML = `${formatMoney(lines.inc)} / 30 min inc GST <small>(${formatMoney(lines.ex)} ex GST)</small>`;
    }
    if (subDisplay) subDisplay.textContent = `${pack.truck} · ${pack.crew}. ${interstate ? "Route and load reviewed before confirmation." : "Duration and final quote confirmed after review."}`;
    truckInputs.forEach(input => { input.checked = input.value === (selectedPackage === "small" ? "small" : "large"); });
    if (crewSelect) {
      crewSelect.closest("label").hidden = selectedPackage === "small";
      if (selectedPackage !== "small") crewSelect.value = selectedPackage;
    }
    const recommendation = document.getElementById("heroTruckRecommendation");
    if (recommendation) recommendation.textContent = `${PACKAGES[SIZES[currentSizeIndex].recommended].truck} recommended. You can choose either truck.`;
  };

  truckInputs.forEach(input => input.addEventListener("change", () => {
    selectedPackage = input.value === "small" ? "small" : preferredLargePackage;
    manualTruck = true;
    updateEstimates();
  }));
  truckInputs.forEach(input => input.addEventListener("click", () => { manualTruck = true; }));
  crewSelect?.addEventListener("change", () => {
    selectedPackage = crewSelect.value;
    preferredLargePackage = selectedPackage;
    manualTruck = true;
    updateEstimates();
  });
  quotePackage?.addEventListener("change", () => {
    const key = quotePackage.selectedOptions[0]?.dataset.package;
    if (PACKAGES[key]) {
      selectedPackage = key;
      if (key !== "small") preferredLargePackage = key;
      manualTruck = true;
      updateEstimates();
    }
    syncQuotePackage();
  });
  quoteForm?.elements.move_scope.addEventListener("change", syncQuotePackage);
  quoteForm?.addEventListener("submit", syncQuotePackage, true);

  window.setHeroScope = (scope, btn) => {
    currentScope = scope;
    scopeTabs.forEach((tab) => {
      tab.classList.remove("is-active");
      tab.setAttribute("aria-selected", "false");
    });
    const activeTab = btn || document.getElementById(`scope-${scope}`) || Array.from(scopeTabs).find((t) => t.textContent.toLowerCase().includes(scope));
    if (activeTab) {
      activeTab.classList.add("is-active");
      activeTab.setAttribute("aria-selected", "true");
    }

    if (pickupInput && dropoffInput) {
      if (scope === "local") {
        pickupInput.placeholder = "e.g. Glenelg, SA";
        dropoffInput.placeholder = "e.g. Stirling or Norwood";
      } else if (scope === "interstate") {
        pickupInput.placeholder = "e.g. Adelaide, SA";
        dropoffInput.placeholder = "e.g. Melbourne VIC or Sydney NSW";
      } else {
        pickupInput.placeholder = "e.g. Adelaide CBD (Building & Level)";
        dropoffInput.placeholder = "e.g. Norwood or Technology Park";
      }
    }
    updateEstimates();
  };

  window.setHeroSize = (size, btn) => {
    currentSizeIndex = typeof size === "number" ? size : Number.parseInt(size, 10) || 0;
    if (!SIZES[currentSizeIndex]) currentSizeIndex = 1;
    if (!manualTruck) selectedPackage = SIZES[currentSizeIndex].recommended;
    sizeBtns.forEach((b) => b.classList.remove("is-active"));
    const activeBtn = btn || sizeBtns[currentSizeIndex];
    if (activeBtn) activeBtn.classList.add("is-active");
    sizeBtns.forEach(b => b.setAttribute("aria-pressed", String(b === activeBtn)));
    updateEstimates();
  };

  window.transferHeroToQuote = () => {
    const targetForm = document.getElementById("quote-form") || document.querySelector('[data-quote-form="quote"]');
    if (!targetForm) return;

    const pickupVal = pickupInput?.value?.trim() || "";
    const dropoffVal = dropoffInput?.value?.trim() || "";

    if (pickupVal) {
      const pickupField = targetForm.querySelector('input[name="pickup_suburb"]');
      if (pickupField) pickupField.value = pickupVal;
    }
    if (dropoffVal) {
      const dropoffField = targetForm.querySelector('input[name="dropoff_suburb"]');
      if (dropoffField) dropoffField.value = dropoffVal;
    }

    const scopeSelect = targetForm.querySelector('select[name="move_scope"]');
    if (scopeSelect) {
      if (currentScope === "interstate") {
        scopeSelect.value = "Interstate move";
      } else if (currentScope === "office") {
        scopeSelect.value = "Office move";
      } else {
        scopeSelect.value = "House move";
      }
      targetForm.dispatchEvent(new Event("zq:move-scope-set"));
    }

    const sizeSelect = targetForm.querySelector('select[name="move_size"]');
    if (sizeSelect) {
      const s = SIZES[currentSizeIndex] || SIZES[1];
      sizeSelect.value = s.label;
    }

    if (quotePackage) {
      quotePackage.value = Array.from(quotePackage.options).find(option => option.dataset.package === selectedPackage)?.value || "";
      syncQuotePackage();
    }
    targetForm.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    const nameInput = targetForm.querySelector('input[name="name"]');
    if (nameInput) {
      setTimeout(() => nameInput.focus(), 400);
    }
  };

  updateEstimates();
  sizeBtns.forEach((button, index) => button.setAttribute("aria-pressed", String(index === currentSizeIndex)));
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

function setupInventoryCalculator() {
  const calcRoot = document.getElementById("calculator");
  if (!calcRoot) return;

  const tabsContainer = document.getElementById("calcCategoryTabs");
  const itemsContainer = document.getElementById("calcItemsGrid");

  const presetButtons = Array.from(calcRoot.querySelectorAll("[data-calc-preset]"));
  const accessSelect = document.getElementById("calcAccess");
  const packingSelect = document.getElementById("calcPacking");
  const storageKey = "zq-calculator-v1";
  let activePreset = "3bed";
  calcQuantities = { ...CALC_PRESETS[activePreset] };

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (saved?.quantities && typeof saved.quantities === "object") {
      calcQuantities = Object.fromEntries(Object.entries(saved.quantities).filter(([id, qty]) =>
        Object.hasOwn(CALC_ITEMS, id) && Number.isSafeInteger(qty) && qty > 0
      ));
      activePreset = Object.hasOwn(CALC_PRESETS, saved.preset) ? saved.preset : null;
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
    renderPresetState();
    const qtySpan = document.getElementById(`qty-${itemId}`);
    if (qtySpan) qtySpan.textContent = calcQuantities[itemId];
    window.recalculateVolume();
  };

  window.applyPreset = (presetKey) => {
    if (!Object.hasOwn(CALC_PRESETS, presetKey)) return;
    activePreset = presetKey;
    calcQuantities = { ...CALC_PRESETS[presetKey] };
    if (presetKey === "clear") {
      if (accessSelect) accessSelect.selectedIndex = 0;
      if (packingSelect) packingSelect.selectedIndex = 0;
    }
    renderPresetState();
    renderItems();
    window.recalculateVolume();
  };

  window.recalculateVolume = () => {
    const totalM3 = Object.entries(calcQuantities).reduce((acc, [id, qty]) => acc + (qty * (CALC_ITEMS[id]?.m3 || 0)), 0);
    const totalItems = Object.values(calcQuantities).reduce((acc, qty) => acc + qty, 0);
    calcCurrentTotalM3 = totalM3;

    // Pure estimate (site-src/data/pricing-math.mjs): ex-GST subtotal from half-hours x rate, GST once on that subtotal.
    // The 1-hour call-out applies to every job, so it is in the total. Packing is quoted separately and is not.
    const accessVal = accessSelect?.value || "easy";
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        quantities: calcQuantities, preset: activePreset, access: accessVal, packing: packingSelect?.value,
      }));
    } catch {
      // A storage restriction must not interrupt the estimate.
    }
    const estimate = calculatorEstimate({ totalM3, access: accessVal, ratesExCents: RATE_EX_GST_CENTS });
    const truckName = estimate ? estimate.truckName : "Select items to calculate";
    const truckCapacity = estimate ? estimate.truckCapacity : 20;
    const rateText = packageRateText(estimate ? estimate.packageKey : "large2");
    const minHours = estimate ? estimate.minHours.toFixed(1) : "2.0";
    const maxHours = estimate ? estimate.maxHours.toFixed(1) : "3.0";
    const fillPct = estimate ? estimate.fillPct : 0;
    const range = (key) => `${formatMoney(estimate.low[key])} – ${formatMoney(estimate.high[key])}`;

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
    if (fillBarNode) fillBarNode.style.width = `${fillPct}%`;

    const estHoursNode = document.getElementById("calcEstHours");
    if (estHoursNode) estHoursNode.textContent = totalM3 > 0 ? `${minHours} – ${maxHours} Hours` : "—";

    const hourlyRateNode = document.getElementById("calcHourlyRate");
    if (hourlyRateNode) hourlyRateNode.textContent = rateText;

    const callOutNode = document.getElementById("calcCallOut");
    if (callOutNode) callOutNode.textContent = estimate ? `${formatMoney(estimate.callOut.inc)} inc GST (${formatMoney(estimate.callOut.ex)} ex GST)` : "—";

    const exNode = document.getElementById("calcSubtotalExGst");
    if (exNode) exNode.textContent = estimate ? range("ex") : "—";

    const gstNode = document.getElementById("calcGstAmount");
    if (gstNode) gstNode.textContent = estimate ? range("gst") : "—";

    const totalCostNode = document.getElementById("calcTotalCostRange");
    if (totalCostNode) totalCostNode.innerHTML = estimate ? `${range("inc")} <small>inc GST</small>` : "—";
  };

  window.sendCalculatorToForm = () => {
    const targetForm = document.getElementById("quote-form") || document.querySelector('[data-quote-form="quote"]');
    if (!targetForm) return;

    const totalItems = Object.values(calcQuantities).reduce((acc, qty) => acc + qty, 0);
    if (totalItems === 0) {
      targetForm.scrollIntoView({ block: "start" });
      return;
    }

    const activeList = Object.entries(calcQuantities)
      .filter(([_, q]) => q > 0)
      .map(([id, q]) => `${CALC_ITEMS[id]?.name || id}: ${q}`)
      .join(", ");

    const accessSelect = document.getElementById("calcAccess");
    const accessLabel = accessSelect?.options[accessSelect.selectedIndex]?.text || "Standard";

    const packingSelect = document.getElementById("calcPacking");
    const packingLabel = packingSelect?.options[packingSelect.selectedIndex]?.text || "Self-Packed";

    const truckName = document.getElementById("calcTruckName")?.textContent || "Truck";
    const estHours = document.getElementById("calcEstHours")?.textContent || "";
    const readCost = (id) => document.getElementById(id)?.textContent?.replace(/\s+/g, " ").trim() || "";
    // Submitted with the enquiry: the ex-GST subtotal, the GST and the GST-inclusive total, exactly as displayed.
    const totalCost = `Ex GST ${readCost("calcSubtotalExGst")} · GST ${readCost("calcGstAmount")} · Total ${readCost("calcTotalCostRange")}, including the 1-hour call-out/travel charge`;

    const inventorySummary = `[Attached Inventory: ${calcCurrentTotalM3.toFixed(1)} m³ | ${truckName} | Est: ${estHours} (${totalCost}) | Access: ${accessLabel} | Packing: ${packingLabel}]\nSelected items: ${activeList}`;

    const messageField = targetForm.querySelector('textarea[name="message"]');
    if (messageField) {
      const existing = messageField.value.trim();
      const cleaned = existing.replace(/\[Attached Inventory:[^\]]*\](?:\nSelected items:[^\n]*)?/s, "").trim();
      messageField.value = cleaned ? `${inventorySummary}\n\n${cleaned}` : inventorySummary;
    }

    let hiddenInput = targetForm.querySelector('input[name="attached_inventory"]');
    if (!hiddenInput) {
      hiddenInput = document.createElement("input");
      hiddenInput.type = "hidden";
      hiddenInput.name = "attached_inventory";
      targetForm.appendChild(hiddenInput);
    }
    hiddenInput.value = `${calcCurrentTotalM3.toFixed(1)} m³ (${truckName})`;

    const sizeSelect = targetForm.querySelector('select[name="move_size"]');
    if (sizeSelect) {
      if (activePreset === "3bed") {
        sizeSelect.value = "Three bedrooms";
      } else if (activePreset === "4bed") {
        sizeSelect.value = "Four or more bedrooms";
      } else if (calcCurrentTotalM3 <= 15) {
        sizeSelect.value = "Two bedrooms";
      } else if (calcCurrentTotalM3 <= 28) {
        sizeSelect.value = "Three bedrooms";
      } else {
        sizeSelect.value = "Four or more bedrooms";
      }
    }

    const banner = document.getElementById("attachedInventoryBanner");
    const bannerText = document.getElementById("attachedInventoryText");
    if (banner && bannerText) {
      bannerText.textContent = `Attached Calculator Load: ${calcCurrentTotalM3.toFixed(1)} m³ (${truckName.split('+')[0].trim()})`;
      banner.classList.remove("hidden");
    }

    targetForm.scrollIntoView({ block: "start" });
    targetForm.querySelector('input[name="name"]')?.focus({ preventScroll: true });
  };

  window.clearAttachedInventory = () => {
    const banner = document.getElementById("attachedInventoryBanner");
    if (banner) banner.classList.add("hidden");

    const targetForm = document.getElementById("quote-form") || document.querySelector('[data-quote-form="quote"]');
    if (targetForm) {
      const messageField = targetForm.querySelector('textarea[name="message"]');
      if (messageField) {
        messageField.value = messageField.value.replace(/\[Attached Inventory:[^\]]*\](?:\nSelected items:[^\n]*)?/s, "").trim();
      }
      const hiddenInput = targetForm.querySelector('input[name="attached_inventory"]');
      if (hiddenInput) hiddenInput.value = "";
    }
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
    const heroPickup = document.getElementById("heroPickup");
    if (heroPickup) heroPickup.value = suburbName;

    const targetForm = document.getElementById("quote-form") || document.querySelector('[data-quote-form="quote"]');
    if (targetForm) {
      const pickupField = targetForm.querySelector('input[name="pickup_suburb"]');
      if (pickupField) pickupField.value = suburbName;
      targetForm.scrollIntoView({ block: "start" });
      const nameInput = targetForm.querySelector('input[name="name"]');
      if (nameInput) setTimeout(() => nameInput.focus(), 400);
    }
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
    const targetForm = document.getElementById("quote-form") || document.querySelector('[data-quote-form="quote"]');
    if (!targetForm) return;

    const pickupField = targetForm.querySelector('input[name="pickup_suburb"]');
    if (pickupField) pickupField.value = "Adelaide SA";

    const dropoffField = targetForm.querySelector('input[name="dropoff_suburb"]');
    if (dropoffField) dropoffField.value = destName;

    const scopeSelect = targetForm.querySelector('select[name="move_scope"]');
    if (scopeSelect) scopeSelect.value = "Interstate move";
    targetForm.dispatchEvent(new Event("zq:move-scope-set"));

    targetForm.scrollIntoView({ block: "start" });
    const nameInput = targetForm.querySelector('input[name="name"]');
    if (nameInput) setTimeout(() => nameInput.focus(), 400);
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
setupHeaderDetails();
setupFooterNavigation();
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

runWhenIdleFast(() => {
  setupRevealAnimations();
  setupInteractiveSpotlights();
  setupAnimatedCounters();
  setupServiceAreaLocator();
  setupFooterSocialLinks();
  setupHeroEstimator();
  setupAssessedScopeGuard();
  setupInventoryCalculator();
  setupSuburbsExplorer();
  setupInterstateMatrix();
});
