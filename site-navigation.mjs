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

// Clearance loads the shared controls without loading moving forms or tracking.
if (document.body.classList.contains("page-clearance")) {
  setupHeaderDetails(document.querySelector(".site-header"));
  setupFooterNavigation();
}
