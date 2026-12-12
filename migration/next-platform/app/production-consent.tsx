'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { initAnalytics, trackCallClick, trackEmailClick, trackFormStart, trackQuoteClick, trackPricePageCTA, trackSuburbCTA, trackServiceCTA } from '../../../analytics.mjs';
import styles from './production-consent.module.css';

type TrackingConfig = { gtmId: string; gaMeasurementId?: string };
type TrackingWindow = Window & {
  dataLayer?: unknown[];
  __analyticsConfig?: TrackingConfig;
  __zqConsentChoice?: { analytics: boolean; advertising: boolean };
  __loadGtag?: () => void;
  __gtagLoaded?: boolean;
  gtag?: (...args: unknown[]) => void;
};

const liveOrigin = 'https://zqremovalsadelaide.com.au';
const priceContexts = new Set([
  '/cheap-removalists-adelaide/', '/affordable-removalists-adelaide/', '/removalist-cost-adelaide/',
  '/moving-quotes-adelaide/', '/fixed-price-removalists-adelaide/', '/budget-removalists-adelaide/',
]);

function setupGoogle(win: TrackingWindow, config: TrackingConfig) {
  win.__analyticsConfig = config;
  const layer = win.dataLayer ??= [];
  // GTM consent commands must be arguments objects rather than arrays.
  // eslint-disable-next-line prefer-rest-params -- GTM distinguishes Arguments from arrays.
  win.gtag = function () { layer.push(arguments); };
  let choice: TrackingWindow['__zqConsentChoice'];
  try {
    const raw = document.cookie.match(/(?:^|;\s*)zq_consent_v1=([^;]+)/)?.[1];
    const stored = raw ? JSON.parse(decodeURIComponent(raw)) : null;
    const age = Date.now() - stored?.updatedAt;
    if (stored?.version === 1 && Number.isFinite(stored.updatedAt) && Number.isFinite(age) && age >= 0 && age < 180 * 24 * 60 * 60 * 1000
        && typeof stored.analytics === 'boolean' && typeof stored.advertising === 'boolean') choice = stored;
  } catch { /* Malformed or unavailable storage is denied. */ }
  win.__zqConsentChoice = choice;
  const ads = choice?.advertising ? 'granted' : 'denied';
  win.gtag('consent', 'default', {
    ad_storage: ads, analytics_storage: choice?.analytics ? 'granted' : 'denied',
    ad_user_data: ads, ad_personalization: ads,
  });
  const id = config.gaMeasurementId;
  if (!id) return;
  win.__loadGtag = () => {
    if (win.__gtagLoaded || !win.__zqConsentChoice?.analytics) return;
    win.__gtagLoaded = true;
    if ([...document.scripts].some((script) => {
      if (!script.src) return false;
      const url = new URL(script.src);
      return url.origin === 'https://www.googletagmanager.com' && url.pathname === '/gtag/js'
        && url.searchParams.get('id') === id;
    })) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(script);
    win.gtag?.('js', new Date());
    win.gtag?.('config', id);
  };
}

export function ProductionConsent({ config, clearancePaths, contexts }: { config: TrackingConfig; clearancePaths: readonly string[]; contexts: Readonly<Record<string, string>> }) {
  useEffect(() => {
    if (window.location.origin !== liveOrigin) return;
    const clearance = (url: URL) => clearancePaths.includes(url.pathname)
      || (url.pathname === '/contact-us/' && url.searchParams.get('quote') === 'clearance');
    const isClearance = clearance(new URL(window.location.href));
    let disposed = false;
    const started = new WeakSet<HTMLFormElement>();

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      // Astro clearance pages intentionally load no optional tags. Crossing
      // that boundary requires a new document rather than carrying loaded tags.
      if (url.origin === liveOrigin && clearance(url) !== isClearance) {
        event.preventDefault();
        window.location.assign(url.href);
        return;
      }
      if (isClearance) return;
      const where = anchor.closest('footer') ? 'footer' : anchor.closest('header') ? 'header' : 'body';
      if (url.protocol === 'tel:') trackCallClick(where);
      else if (url.protocol === 'mailto:') trackEmailClick(where);
      else if (url.origin === liveOrigin && url.pathname === '/contact-us/') {
        trackQuoteClick(where);
        const from = window.location.pathname;
        if (priceContexts.has(from)) trackPricePageCTA(from);
        else if (contexts[from] === 'suburb') trackSuburbCTA(from);
        else if (contexts[from] === 'service') trackServiceCTA(from);
      }
    };
    const onFocus = (event: FocusEvent) => {
      const form = event.target instanceof Element ? event.target.closest<HTMLFormElement>('form#quote-form') : null;
      if (!form || form.querySelector<HTMLInputElement>('input[name=enquiry_type]')?.value !== 'moving' || started.has(form)) return;
      started.add(form);
      const key = 'zq_form_started:' + window.location.pathname + ':quote_form';
      try {
        if (window.sessionStorage.getItem(key)) return;
        window.sessionStorage.setItem(key, '1');
      } catch { /* Tracking should not require session storage. */ }
      trackFormStart('quote_form');
    };
    document.addEventListener('click', onClick, true);

    if (!isClearance) {
      setupGoogle(window, config);
      document.addEventListener('focusin', onFocus);
      // Reuse Astro's expiry, explicit opt-in, cookie revocation, and tag loader.
      void import('../../../consent-manager.mjs').then(() => { if (!disposed) initAnalytics(); });
    }
    return () => {
      disposed = true;
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('focusin', onFocus);
    };
  }, [clearancePaths, config, contexts]);

  return <>
    <section className={styles.banner} data-consent-banner aria-label="Privacy preferences" hidden>
      <p><strong>Privacy preferences</strong></p>
      <p>We use optional analytics and advertising storage only with your permission. You can change your choice at any time. <Link href="/privacy-policy/" prefetch={false}>Read our privacy policy.</Link></p>
      <div className={styles.options} data-consent-preferences hidden>
        <label><input type="checkbox" data-consent-analytics /> Analytics</label>
        <label><input type="checkbox" data-consent-advertising /> Advertising</label>
      </div>
      <div className={styles.actions}>
        <button type="button" data-consent-accept>Accept all</button>
        <button type="button" data-consent-reject>Reject optional</button>
        <button type="button" data-consent-customize aria-expanded="false">Set preferences</button>
        <button type="button" data-consent-save hidden>Save preferences</button>
      </div>
    </section>
    <button className={styles.manage} type="button" data-consent-manage hidden>Privacy choices</button>
  </>;
}
