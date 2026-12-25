import { test, expect, type Page, type Route } from '@playwright/test';
import { mountProductionOrigin } from './helpers/server';
import { showQuoteSteps } from './helpers/quote-steps';

const WEB3FORMS = 'https://api.web3forms.com/submit';
const PROD_ORIGIN = 'https://zqremovalsadelaide.com.au';
const VERIFIED_GTM = 'GTM-N5B9KRS4';
const VERIFIED_GA4 = 'G-887EXC1LVD';
const LEGACY_GTM = 'GTM-WJGKPXFL';
const LEGACY_GA4 = 'G-MNHNPP0087';
const FORBIDDEN_GTM = 'GTM-M63JKBG7';

const SENSITIVE_VALUES = [
  'Synthetic Customer',
  '0400000000',
  '0400 000 000',
  'customer@example.invalid',
  '123 Secret Street',
  'Private move note xyz',
  'Family heirloom album',
];

const UUID_V4 = /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

async function installLayerSpy(page: Page) {
  await page.addInitScript(() => {
    const capture = (entry: any) => {
      try {
        let normalized: any;
        if (entry && typeof entry.length === 'number' && !Array.isArray(entry) && typeof entry[0] === 'string') {
          normalized = Array.from(entry);
        } else {
          normalized = JSON.parse(JSON.stringify(entry));
        }
        const logs = JSON.parse(sessionStorage.getItem('zq_p3_log') || '[]');
        logs.push(normalized);
        sessionStorage.setItem('zq_p3_log', JSON.stringify(logs));
      } catch {}
    };
    const existing = window.dataLayer || [];
    for (const item of existing) capture(item);
    const originalPush = existing.push.bind(existing);
    existing.push = (...items: any[]) => {
      for (const item of items) capture(item);
      return originalPush(...items);
    };
    window.dataLayer = existing;
  });
}

async function readLayerLog(page: Page): Promise<any[]> {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('zq_p3_log') || '[]'));
}

async function clearLayerLog(page: Page) {
  await page.evaluate(() => sessionStorage.setItem('zq_p3_log', '[]'));
}

async function setupRouteCapture(
  page: Page,
  baseURL: string | undefined,
  {
    stubGtm = true,
    stubGtag = true,
    blockGoogleScripts = false,
  }: { stubGtm?: boolean; stubGtag?: boolean; blockGoogleScripts?: boolean } = {},
) {
  const externalRequests: string[] = [];
  await mountProductionOrigin(page, baseURL, {
    onExternalRequest: (url) => externalRequests.push(url),
    externalHandler: async (route: Route, url: URL) => {
      if (blockGoogleScripts && /googletagmanager\.com/.test(url.hostname)) {
        await route.abort();
        return;
      }
      if (stubGtm && url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js') {
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: 'window.__stubGtmLoaded = (window.__stubGtmLoaded || 0) + 1; window.google_tag_manager = window.google_tag_manager || {};',
        });
        return;
      }
      if (stubGtag && url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: 'window.__stubGtagLoaded = (window.__stubGtagLoaded || 0) + 1;',
        });
        return;
      }
      await route.abort();
    },
  });
  return externalRequests;
}

function assertNoSensitivePayload(items: any[]) {
  const text = JSON.stringify(items);
  for (const val of SENSITIVE_VALUES) {
    expect(text).not.toContain(val);
  }
  expect(text).not.toMatch(/submission_id|lead_id/i);
  expect(text).not.toMatch(UUID_V4);
}

function isGoogleRequest(url: string) {
  return /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|googleadservices\.com|doubleclick\.net|googlesyndication\.com|fbevents\.js/i.test(url);
}

function isAdRequest(url: string) {
  return /googleadservices\.com|doubleclick\.net|googlesyndication\.com|pagead|fbevents\.js/i.test(url);
}

function isLegacyRequest(url: string) {
  return url.includes(LEGACY_GTM) || url.includes(LEGACY_GA4) || url.includes(FORBIDDEN_GTM);
}

async function fillMovingForm(page: Page) {
  const form = page.locator('form[data-quote-form="quote"]').first();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements) as HTMLInputElement[]) {
      if (!field.name || !field.required) continue;
      if (field.tagName === 'SELECT') {
        const select = field as unknown as HTMLSelectElement;
        select.value = Array.from(select.options).find((o) => o.value)?.value || '';
      } else if (field.type === 'radio' || field.type === 'checkbox') {
        field.checked = true;
      } else if (field.type === 'email') field.value = 'customer@example.invalid';
      else if (field.type === 'tel') field.value = '0400000000';
      else if (field.type === 'date') field.value = '2027-01-15';
      else if (field.type === 'number') field.value = '1';
      else if (field.name.includes('address') || field.name.includes('suburb')) field.value = '123 Secret Street';
      else field.value = 'Synthetic Customer';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  return form;
}

async function seedClearanceLiveForm(page: Page) {
  await page.evaluate(() => {
    const existing = document.querySelector('[data-clearance-enquiry]') as HTMLFormElement | null;
    if (existing) existing.remove();
    const wrap = document.createElement('section');
    wrap.innerHTML = `
      <form data-clearance-enquiry method="post" action="https://api.web3forms.com/submit">
        <select name="service" required><option value="">Select</option><option value="estate">Estate</option></select>
        <input name="suburb" required value="Andrews Farm" />
        <input name="name" required value="Synthetic Customer" />
        <input name="phone" required value="0400000000" />
        <input name="email" type="email" required value="customer@example.invalid" />
        <textarea name="notes">Private move note xyz</textarea>
        <input name="requiredDate" type="date" />
        <select name="partnerRole" disabled><option value=""></option></select>
        <input type="checkbox" name="consent" required checked />
        <p data-clearance-status role="status" tabindex="-1"></p>
        <button type="submit" data-clearance-submit>Submit</button>
      </form>
      <section data-clearance-confirmation tabindex="-1" hidden><h2>Confirmed</h2></section>
    `;
    document.querySelector('main')?.appendChild(wrap);
  });
  await page.evaluate(async () => {
    const modPath = '/clearance-quote.mjs';
    await import(/* @vite-ignore */ modPath);
  });
}

test('1. Initial visitor without consent makes zero Google/Ad requests and sets all 4 defaults denied', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await expect(page.locator('[data-consent-banner]')).toBeVisible();
  await page.waitForTimeout(400);

  expect(requests.filter(isGoogleRequest)).toEqual([]);
  expect(await page.locator('script[src*="googletagmanager.com"], iframe[src*="googletagmanager.com"]').count()).toBe(0);
  const log = await readLayerLog(page);
  const defaults = log.filter((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === 'default');
  expect(defaults.length).toBeGreaterThanOrEqual(1);
  expect(defaults[0][2]).toEqual({
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
});

test('2 & 4. Analytics consent granted loads GTM-N5B9KRS4 once, pushes zq_analytics_ready once, and keeps advertising denied', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);
  await page.waitForTimeout(300);

  expect(requests.filter(isAdRequest)).toEqual([]);
  expect(requests.filter(isLegacyRequest)).toEqual([]);
  expect(requests.filter((u) => u.includes('/gtag/js'))).toEqual([]);

  const log = await readLayerLog(page);
  const ready = log.filter((e) => e?.event === 'zq_analytics_ready');
  expect(ready).toEqual([{
    event: 'zq_analytics_ready',
    analytics_allowed: true,
    page_type: 'moving',
    service_category: 'removals',
  }]);
  const updates = log.filter((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === 'update');
  expect(updates.at(-1)?.[2]).toEqual({
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
});

test('3. Analytics consent rejected keeps all optional measurement disabled', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.waitForTimeout(400);

  expect(requests.filter(isGoogleRequest)).toEqual([]);
  expect(await page.locator('[data-consent-manage]').isVisible()).toBe(true);
});

test('5. Returning consented visitor loads GTM-N5B9KRS4 once and keeps advertising denied', async ({ page, context, baseURL }) => {
  await context.addCookies([{
    name: 'zq_consent_v1',
    value: encodeURIComponent(JSON.stringify({ version: 1, analytics: true, advertising: true, updatedAt: Date.now() })),
    url: PROD_ORIGIN,
  }]);
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);
  expect(requests.filter(isAdRequest)).toEqual([]);
  expect(requests.filter(isLegacyRequest)).toEqual([]);
  const log = await readLayerLog(page);
  expect(log.filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(1);
  const updates = log.filter((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === 'update');
  expect(updates[0][2].ad_storage).toBe('denied');
  expect(updates[0][2].ad_user_data).toBe('denied');
  expect(updates[0][2].ad_personalization).toBe('denied');
});

test('6. Consent withdrawal clears analytics cookies, blocks future events, and reloads clean when form is clean', async ({ page, context, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);
  await page.evaluate(() => {
    document.cookie = '_ga=GA1.1.12345; Path=/';
    document.cookie = '_ga_887EXC1LVD=GS1.1.12345; Path=/';
    document.cookie = '_gcl_au=1.1.12345; Path=/';
  });

  await Promise.all([
    page.waitForLoadState('load'),
    (async () => {
      await page.getByRole('button', { name: 'Privacy choices' }).click();
      await page.locator('[data-consent-analytics]').setChecked(false);
      await page.getByRole('button', { name: 'Save preferences' }).click();
    })(),
  ]);
  await page.waitForTimeout(300);
  const cookies = (await context.cookies(PROD_ORIGIN)).map((c) => c.name);
  expect(cookies).not.toContain('_ga');
  expect(cookies).not.toContain('_ga_887EXC1LVD');
  expect(cookies).not.toContain('_gcl_au');
  expect(requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`))).toHaveLength(1);
});

test('7 & 11 & 12 & 13. Moving enquiry accepted emits exact generate_lead once; no duplicate on thank-you visit or refresh', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await page.route(WEB3FORMS, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
  });
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);

  const form = await fillMovingForm(page);
  await form.evaluate((el: HTMLFormElement) => el.requestSubmit());
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  const log = await readLayerLog(page);
  const leads = log.filter((e) => e?.event === 'generate_lead');
  expect(leads).toEqual([{
    event: 'generate_lead',
    analytics_allowed: true,
    page_type: 'moving',
    lead_type: 'moving',
    form_name: 'quote_form',
    service_category: 'removals',
  }]);
  expect(log.filter((e) => e?.event === 'zq_quote_submitted')).toHaveLength(0);
  assertNoSensitivePayload(leads);

  // Refresh thank-you page: must not emit another lead.
  await page.reload();
  await showQuoteSteps(page);
  await page.waitForTimeout(300);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'generate_lead')).toHaveLength(1);

  // Direct thank-you visit in clean state emits zero leads.
  await clearLayerLog(page);
  await page.goto(`${PROD_ORIGIN}/thank-you/`);
  await showQuoteSteps(page);
  await page.waitForTimeout(300);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'generate_lead')).toHaveLength(0);
});

test('8. Failed moving enquiry emits moving_quote_error and zero generate_lead', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await page.route(WEB3FORMS, async (route) => {
    await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Server error' }) });
  });
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);
  const form = await fillMovingForm(page);
  await form.evaluate((el: HTMLFormElement) => el.requestSubmit());
  await expect(page.locator('[data-form-feedback]').first()).toHaveClass(/is-error/);
  await page.waitForTimeout(200);

  const log = await readLayerLog(page);
  expect(log.filter((e) => e?.event === 'generate_lead')).toHaveLength(0);
  expect(log.filter((e) => e?.event === 'moving_quote_error').length).toBe(1);
  assertNoSensitivePayload(log.filter((e) => e?.event === 'moving_quote_error'));
});

test('9, 10, 17, 18 & 19. Clearance division uses direct GA4 only, zero GTM/Ads, moving-clearance cross-nav isolated', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);

  // Start on moving page, grant analytics, then navigate to clearance (if built in clearance mode).
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);

  const res = await page.goto(`${PROD_ORIGIN}/property-clearance-adelaide/`);
  test.skip(res?.status() === 404, 'Run with clearance-enabled build for full clearance route verification.');
  await expect.poll(() => requests.filter((u) => u.includes(`gtag/js?id=${VERIFIED_GA4}`)).length).toBe(1);
  const hasGtmAfterNav = await page.evaluate(() => Boolean(window.__zqGtmLoaded));
  expect(hasGtmAfterNav).toBe(false);
  expect(requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`))).toHaveLength(1); // Only from prior moving document.

  // Mock failed then accepted clearance submission on clearance page.
  await clearLayerLog(page);
  await seedClearanceLiveForm(page);
  let call = 0;
  await page.route(WEB3FORMS, async (route) => {
    call += 1;
    if (call === 1) {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false }) });
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    }
  });

  // First edit triggers clearance_quote_start once.
  const notes = page.locator('[data-clearance-enquiry] textarea[name="notes"]');
  await notes.fill('First edit');
  await notes.fill('Second edit');
  await page.locator('[data-clearance-enquiry] select[name="service"]').selectOption('estate');
  await page.locator('[data-clearance-submit]').click();
  await expect(page.locator('[data-clearance-status]')).toContainText(/could not confirm/i);

  let log = await readLayerLog(page);
  const clearanceEvents = () => log.filter((e) => Array.isArray(e) && e[0] === 'event');
  expect(clearanceEvents().filter((e) => e[1] === 'clearance_quote_start')).toHaveLength(1);
  expect(clearanceEvents().filter((e) => e[1] === 'clearance_quote_error')).toHaveLength(1);
  expect(clearanceEvents().filter((e) => e[1] === 'clearance_enquiry_accepted')).toHaveLength(0);
  expect(clearanceEvents().filter((e) => e[1] === 'generate_lead')).toHaveLength(0);

  // Retry succeeds.
  await page.locator('[data-clearance-submit]').click();
  await expect(page.locator('[data-clearance-confirmation]')).toBeVisible();
  log = await readLayerLog(page);
  const accepted = clearanceEvents().filter((e) => e[1] === 'clearance_enquiry_accepted');
  expect(accepted).toHaveLength(1);
  expect(accepted[0][2]).toEqual({
    send_to: VERIFIED_GA4,
    lead_type: 'clearance',
    service_category: 'property_clearance',
  });
  assertNoSensitivePayload(clearanceEvents());

  // Navigate back to moving page: full navigation restores GTM-N5B9KRS4 only.
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(2);
  expect(await page.evaluate(() => Boolean(window.__zqGtagLoaded))).toBe(false);
});

test('9b & 14b & 15b. Clearance pricing/service views, phone/email clicks, and assessment CTA use direct GA4 only', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  const res = await page.goto(`${PROD_ORIGIN}/property-clearance-adelaide/`);
  test.skip(res?.status() === 404, 'Run with clearance-enabled build for full clearance route verification.');
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);

  await page.evaluate(() => {
    const tel = document.querySelector('a[href^="tel:"]') as HTMLAnchorElement | null;
    tel?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    tel?.click();
    const mail = document.querySelector('a[href^="mailto:"]') as HTMLAnchorElement | null;
    mail?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    mail?.click();
    const cta = document.querySelector('a[href^="/get-clearance-quote/"]') as HTMLAnchorElement | null;
    cta?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    cta?.click();
  });
  await page.waitForTimeout(150);
  const log = await readLayerLog(page);
  const cfg = log.filter((e) => Array.isArray(e) && e[0] === 'config' && e[1] === VERIFIED_GA4);
  expect(cfg).toHaveLength(1);
  expect(cfg[0][2]).toMatchObject({
    send_page_view: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const evs = log.filter((e) => Array.isArray(e) && e[0] === 'event');
  expect(evs.filter((e) => e[1] === 'service_view')).toHaveLength(1);
  expect(evs.filter((e) => e[1] === 'phone_click')).toHaveLength(1);
  expect(evs.filter((e) => e[1] === 'email_click')).toHaveLength(1);
  expect(evs.filter((e) => e[1] === 'clearance_cta_click')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(0);
  assertNoSensitivePayload(evs);

  await clearLayerLog(page);
  await page.goto(`${PROD_ORIGIN}/house-clearance-prices-adelaide/`);
  await showQuoteSteps(page);
  await page.waitForTimeout(200);
  const pLog = await readLayerLog(page);
  expect(pLog.filter((e) => Array.isArray(e) && e[0] === 'event' && e[1] === 'pricing_view')).toHaveLength(1);
});

test('11b. Duplicate submission callback with identical internal UUIDv4 emits exactly one generate_lead', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);
  const counts = await page.evaluate(async () => {
    const modPath = '/analytics.mjs';
    const analytics = await import(/* @vite-ignore */ modPath);
    const id = '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14';
    const first = analytics.trackFormSuccess('quote_form', id);
    const second = analytics.trackFormSuccess('quote_form', id);
    return { first, second };
  });
  expect(counts).toEqual({ first: true, second: false });
  expect((await readLayerLog(page)).filter((e) => e?.event === 'generate_lead')).toHaveLength(1);
});

test('14c & 15c. Moving pricing_view, service_view and quote_cta_click emit once with zero manual page_view', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/removalists-adelaide-prices/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const cta = document.querySelector('a[href="/contact-us/#quote-form"]') as HTMLAnchorElement | null;
    cta?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    cta?.click();
  });
  await page.waitForTimeout(150);
  const log = await readLayerLog(page);
  expect(log.filter((e) => e?.event === 'page_view')).toHaveLength(0);
  expect(log.filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'pricing_view')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'quote_cta_click')).toHaveLength(1);

  await clearLayerLog(page);
  await page.goto(`${PROD_ORIGIN}/house-removals-adelaide/`);
  await showQuoteSteps(page);
  await page.waitForTimeout(200);
  const sLog = await readLayerLog(page);
  expect(sLog.filter((e) => e?.event === 'service_view')).toHaveLength(1);
  expect(sLog.filter((e) => e?.event === 'service_view')[0].service_name).toBe('house-removals');
});

test('22 & 26. Unknown page classification (404) and missing config fail closed', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/404.html`);
  await showQuoteSteps(page);
  await page.waitForTimeout(300);
  expect(requests.filter(isGoogleRequest)).toEqual([]);
  expect(await page.locator('[data-consent-banner]').count()).toBe(0);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(0);

  // Missing measurement config on a valid moving route must fail closed without errors or requests.
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await expect.poll(() => requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length).toBe(1);
  const gtmCountBefore = requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`)).length;
  await clearLayerLog(page);
  const missingResult = await page.evaluate(async () => {
    delete (window as any).__zqMeasurementConfig;
    delete (window as any).__analyticsConfig;
    const modPath = '/analytics.mjs';
    const analytics = await import(/* @vite-ignore */ modPath);
    return analytics.trackFormSuccess('quote_form', '8a2f7c1d-5b3e-4c9a-9f12-6d4e8b0a1c3f');
  });
  expect(missingResult).toBe(false);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'generate_lead')).toHaveLength(0);
  expect(requests.filter((u) => u.includes(`gtm.js?id=${VERIFIED_GTM}`))).toHaveLength(gtmCountBefore);
});

test('14, 15 & 16. Phone, email, and moving form first edit emit clean fixed-vocabulary events; no whatsapp_click', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);

  await page.evaluate(() => {
    const tel = document.querySelector('a[href^="tel:"]') as HTMLAnchorElement | null;
    tel?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    tel?.click();
    const mail = document.querySelector('a[href^="mailto:"]') as HTMLAnchorElement | null;
    mail?.addEventListener('click', (e) => e.preventDefault(), { once: true });
    mail?.click();
  });

  const nameInput = page.locator('form[data-quote-form="quote"] input[name="name"]').first();
  await nameInput.fill('Synthetic Customer');
  await nameInput.fill('Synthetic Customer Two');
  await page.waitForTimeout(200);

  const log = await readLayerLog(page);
  expect(log.filter((e) => e?.event === 'phone_click')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'email_click')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'moving_quote_start')).toHaveLength(1);
  expect(log.filter((e) => e?.event === 'whatsapp_click')).toHaveLength(0);
  for (const evt of log.filter((e) => ['phone_click', 'email_click', 'moving_quote_start'].includes(e?.event))) {
    expect(['header', 'body', 'form', 'footer']).toContain(evt.cta_location);
    expect(evt.analytics_allowed).toBe(true);
    expect(evt.page_type).toBe('moving');
    expect(evt.service_category).toBe('removals');
  }
  assertNoSensitivePayload(log.filter((e) => e?.event));
});

test('20. Blocked Google scripts never block customer quote submission or confirmation redirect', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL, { blockGoogleScripts: true });
  await page.route(WEB3FORMS, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
  });
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  const form = await fillMovingForm(page);
  await form.evaluate((el: HTMLFormElement) => el.requestSubmit());
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('21, 22, 23, 25 & 26. Unknown/preview hostname and missing config fail closed with zero production or legacy requests', async ({ page, baseURL }) => {
  const requests = await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  // Load directly on loopback preview origin (not zqremovalsadelaide.com.au).
  await page.goto(`${baseURL}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(400);
  expect(requests.filter(isGoogleRequest)).toEqual([]);
  expect(requests.filter(isLegacyRequest)).toEqual([]);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(0);
});

test('24. Sensitive query parameters and fragments are stripped from page_location and page_referrer', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/?email=customer@example.invalid&phone=0400000000&gclid=abc123&utm_source=google#private`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);
  const log = await readLayerLog(page);
  const setCmd = log.find((e) => Array.isArray(e) && e[0] === 'set');
  expect(setCmd?.[1]?.page_location).toBe(`${PROD_ORIGIN}/contact-us/?utm_source=google`);
  assertNoSensitivePayload([setCmd]);
});

test('27. Consent withdrawal during dirty form submission preserves form flow and blocks lead conversion', async ({ page, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  let releaseSubmit!: () => void;
  const hold = new Promise<void>((resolve) => { releaseSubmit = resolve; });
  await page.route(WEB3FORMS, async (route) => {
    await hold;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
  });
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  const form = await fillMovingForm(page);
  await form.evaluate((el: HTMLFormElement) => el.requestSubmit());

  // Withdraw consent while Web3Forms request is in flight (dirty form prevents reload).
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').setChecked(false);
  await page.getByRole('button', { name: 'Save preferences' }).click();
  expect(await page.evaluate(() => Boolean(window.__zqAnalyticsRevoked))).toBe(true);
  expect(await form.locator('input[name="name"]').inputValue()).toBe('Synthetic Customer');

  releaseSubmit();
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  const log = await readLayerLog(page);
  expect(log.filter((e) => e?.event === 'generate_lead')).toHaveLength(0);
});

test('28. bfcache pageshow restoration after external revocation disables further events without replaying ready', async ({ page, context, baseURL }) => {
  await setupRouteCapture(page, baseURL);
  await installLayerSpy(page);
  await page.goto(`${PROD_ORIGIN}/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(200);
  await context.addCookies([{
    name: 'zq_consent_v1',
    value: encodeURIComponent(JSON.stringify({ version: 1, analytics: false, advertising: false, updatedAt: Date.now() })),
    url: PROD_ORIGIN,
  }]);
  await page.evaluate(() => {
    const form = document.createElement('form');
    form.setAttribute('data-quote-form', 'quote');
    form.dataset.zqDirty = 'true';
    document.body.appendChild(form);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  expect(await page.evaluate(() => Boolean(window.__zqAnalyticsRevoked))).toBe(true);
  expect((await readLayerLog(page)).filter((e) => e?.event === 'zq_analytics_ready')).toHaveLength(1);
});
