function closeDetails(detailsList, keepOpen = null) {
  detailsList.forEach((details) => {
    if (details !== keepOpen && details.open) {
      details.open = false;
      details.querySelector("summary")?.setAttribute("aria-expanded", "false");
    }
  });
}

export function setupFooterNavigation() {
  const navigation = document.querySelector(".footer-navigation");
  if (!navigation) return;
  const desktop = window.matchMedia("(min-width: 768px)");
  const sync = () => { navigation.open = desktop.matches; };
  sync();
  desktop.addEventListener("change", sync);
}

export function setupHeaderDetails(siteHeader, onMobileOpen) {
  const headerDetails = Array.from(siteHeader?.querySelectorAll("details") ?? []);
  if (!siteHeader || headerDetails.length === 0) {
    return;
  }

  for (const link of siteHeader.querySelectorAll('a[href^="/"]')) {
    if (!link.hash && link.pathname === window.location.pathname) link.setAttribute("aria-current", "page");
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
      onMobileOpen?.();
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

export function setupStickyCta() {
  const stickyCta = document.getElementById("sticky-cta");
  if (!stickyCta) {
    return;
  }

  const formObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle("is-near-viewport", entry.isIntersecting));
    stickyCta.classList.toggle("is-form-near", Boolean(document.querySelector('[data-quote-form].is-near-viewport, [data-clearance-enquiry].is-near-viewport')));
  });
  const formSelector = "[data-quote-form], [data-clearance-enquiry]";
  document.querySelectorAll('[data-quote-form] button[type="submit"], [data-clearance-enquiry] button[type="submit"]').forEach((submit) => {
    const form = submit.closest(formSelector);
    if (form) formObserver.observe(form);
  });

  // The bar duplicates the hero actions, so it waits until they have left the
  // screen, and it steps aside while a field (and its keyboard) is in use.
  // Only the opening section counts: later blocks reuse the same action rows.
  const heroActions = document.querySelector("main section")?.querySelector(".zqh-actions, .hero-actions");
  // Clearance pages have no other quote action on the first screen of a phone,
  // so their bar shows at load and steps back once the hero buttons are in view.
  const startsVisible = document.body.classList.contains("page-clearance");
  let heroActionsVisible = false;
  let isTyping = false;

  const syncState = () => {
    const isPastHero = startsVisible || window.scrollY > 500;
    stickyCta.classList.toggle("is-visible", isPastHero && !heroActionsVisible && !isTyping);
  };

  if (heroActions) {
    new IntersectionObserver(([entry]) => {
      heroActionsVisible = entry.isIntersecting;
      syncState();
    }).observe(heroActions);
  }
  const textField = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select';
  document.addEventListener("focusin", (event) => {
    if (!event.target.matches(textField)) return;
    isTyping = true;
    syncState();
  });
  // Leaving a field usually means a button is being pressed. Returning at once
  // would put the bar under that press, so wait for the click to finish.
  document.addEventListener("focusout", () => {
    window.setTimeout(() => {
      isTyping = Boolean(document.activeElement?.matches(textField));
      syncState();
    }, 400);
  });

  syncState();
  window.addEventListener("scroll", syncState, { passive: true });
}

// Clearance loads the shared controls without loading moving forms or tracking.
if (document.body.classList.contains("page-clearance")) {
  setupHeaderDetails(document.querySelector(".site-header"));
  setupFooterNavigation();
  setupStickyCta();
}
