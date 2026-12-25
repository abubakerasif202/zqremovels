import { test, expect, type Page, type Route } from '@playwright/test';
import { mountProductionOrigin } from './helpers/server';
import axe from 'axe-core';
import { showQuoteSteps } from './helpers/quote-steps';

const WEB3FORMS = 'https://api.web3forms.com/submit';
const PROD_ORIGIN = 'https://zqremovalsadelaide.com.au';
const VERIFIED_GTM = 'GTM-N5B9KRS4';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

test.beforeEach(async ({ page, baseURL }) => {
  await mountProductionOrigin(page, baseURL, {
    externalHandler: async (route: Route, url: URL) => {
      if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js') {
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: 'window.__stubGtmLoaded = (window.__stubGtmLoaded || 0) + 1; window.google_tag_manager = window.google_tag_manager || {};',
        });
        return;
      }
      await route.abort();
    },
  });
  await page.addInitScript(() => {
    const originalFetch = window.fetch;
    window.fetch = (input, init) => {
      if (input !== '/api/operations-booking/') return originalFetch(input, init);
      const copies = JSON.parse(sessionStorage.getItem('qa_copies') || '[]');
      copies.push({ ...init, body: JSON.parse(String(init?.body)) });
      sessionStorage.setItem('qa_copies', JSON.stringify(copies));
      if (sessionStorage.getItem('qa_hang')) return new Promise<Response>(() => {});
      return Promise.reject(new TypeError('Operations unavailable'));
    };
    const layer: any[] = [];
    const originalPush = layer.push.bind(layer);
    layer.push = (...items: any[]) => {
      for (const item of items) {
        if (item && typeof item === 'object' && !Array.isArray(item) && typeof item.event === 'string' && [
          'zq_analytics_ready',
          'zq_quote_submitted',
          'generate_lead',
          'phone_click',
          'email_click',
          'whatsapp_click',
          'moving_quote_start',
          'moving_quote_error',
          'zq_quote_validation_error',
        ].includes(item.event)) {
          const events = JSON.parse(sessionStorage.getItem('qa_events') || '[]');
          events.push(item);
          sessionStorage.setItem('qa_events', JSON.stringify(events));
        }
      }
      return originalPush(...items);
    };
    window.dataLayer = layer;
  });
});

async function operationsCopies(page: Page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_copies') || '[]'));
}

async function events(page: Page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_events') || '[]'));
}

async function acceptAnalytics(page: Page) {
  await page.getByRole('button', { name: 'Accept analytics' }).click();
}

async function fillForm(page: Page) {
  const form = page.locator('form[data-quote-form="quote"]').first();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements) as HTMLInputElement[]) {
      if (!field.name || !field.required) continue;
      if (field.tagName === 'SELECT') {
        const select = field as unknown as HTMLSelectElement;
        select.value = Array.from(select.options).find(option => option.value)?.value || '';
      } else if (field.type === 'radio' || field.type === 'checkbox') {
        field.checked = true;
      } else if (field.type === 'email') field.value = 'qa@example.com';
      else if (field.type === 'tel') field.value = '0400000000';
      else if (field.type === 'date') field.value = '2027-01-01';
      else if (field.type === 'number') field.value = '1';
      else field.value = 'QA fixture';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    element.requestSubmit();
  });
}

async function mockWeb3Forms(page: Page, response: { status?: number; body: string }) {
  await page.route(WEB3FORMS, (route: Route) => route.fulfill({
    status: response.status ?? 200,
    contentType: 'application/json',
    body: response.body,
  }));
}

test('only provider-accepted Web3Forms responses emit the verified generate_lead contract', async ({ page }) => {
  let requestCount = 0;
  let payload: Record<string, unknown> | undefined;
  await page.route(WEB3FORMS, async route => {
    requestCount++;
    payload = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, body: { message: 'Email sent successfully!' } }),
    });
  });

  await page.goto(`${PROD_ORIGIN}/contact-us/?gclid=qa-gclid&utm_source=google`);
  await showQuoteSteps(page);
  await acceptAnalytics(page);
  await expect(page.locator('form[data-quote-form="quote"] input[name="redirect"]')).toHaveValue('https://zqremovalsadelaide.com.au/thank-you/');
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  await expect.poll(async () => (await events(page)).filter((item: any) => item.event === 'generate_lead').length).toBe(1);

  expect(requestCount).toBe(1);
  expect(payload?.access_key).toBeTruthy();
  expect(payload?.email).toBe('qa@example.com');
  expect(payload?.source_page).toContain('/contact-us/?gclid=qa-gclid&utm_source=google');
  expect(payload?.redirect).toBeUndefined();
  expect(payload?.botcheck).toBeUndefined();
  // Attribution storage remains disabled while advertising consent is denied.
  expect(payload?.gclid).toBe('');

  const recorded = await events(page);
  expect(recorded.filter((item: any) => item.event === 'zq_quote_submitted')).toHaveLength(0);
  const leads = recorded.filter((item: any) => item.event === 'generate_lead');
  expect(leads).toEqual([{
    event: 'generate_lead',
    analytics_allowed: true,
    page_type: 'moving',
    lead_type: 'moving',
    form_name: 'quote_form',
    service_category: 'removals',
  }]);
  expect(JSON.stringify(recorded)).not.toMatch(/qa@example|0400000000|QA fixture|submission_id|lead_id/i);

  const copies = await operationsCopies(page);
  expect(copies).toHaveLength(1);
  expect(copies[0]).toMatchObject({
    method: 'POST',
    keepalive: true,
    referrerPolicy: 'origin',
    body: { source_page: '/contact-us/', email: 'qa@example.com' },
  });
  expect(copies[0].body.submission_id).toMatch(UUID_V4);
  expect(JSON.stringify(copies)).not.toMatch(/access_key|gclid|utm_|qa-gclid|subject|redirect_url/);
});

test('native required-field validation prevents any Web3Forms request', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => {
    requestCount++;
    await route.fulfill({ json: { success: true } });
  });
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.locator('form[data-quote-form="quote"] button[type="submit"]').first().click();
  expect(requestCount).toBe(0);
  expect(await events(page)).toEqual([]);
});

test('a rejected quote submit reports PII-free moving_quote_error with consent and nothing without it', async ({ page }) => {
  await page.route(WEB3FORMS, route => route.fulfill({ json: { success: true } }));
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  const submit = page.locator('form[data-quote-form="quote"] button[type="submit"]').first();
  await submit.click();
  expect(await events(page)).toEqual([]);

  await acceptAnalytics(page);
  await submit.click();
  await expect.poll(async () => (await events(page)).filter((e: any) => e.event === 'moving_quote_error').length).toBe(1);
  await submit.click();
  await expect.poll(async () => (await events(page)).filter((e: any) => e.event === 'moving_quote_error').length).toBe(2);
  const errors = (await events(page)).filter((e: any) => e.event === 'moving_quote_error');
  for (const item of errors) {
    expect(item).toEqual({
      event: 'moving_quote_error',
      analytics_allowed: true,
      page_type: 'moving',
      service_category: 'removals',
      form_name: 'quote_form',
      cta_location: 'form',
    });
  }
  expect(new URL(page.url()).pathname).toBe('/contact-us/');
});

for (const scenario of [
  { name: 'provider rejection', status: 200, body: { success: false, message: 'Request rejected' } },
  { name: 'HTTP 500 with misleading receipt', status: 500, body: { success: true } },
  { name: 'HTTP failure', status: 503, body: { success: false, message: 'Unavailable' } },
  { name: 'missing success receipt', status: 200, body: { message: 'Unknown result' } },
  { name: 'truthy non-boolean success', status: 200, body: { success: 'true' } },
]) {
  test(`no conversion for ${scenario.name}`, async ({ page }) => {
    await mockWeb3Forms(page, { status: scenario.status, body: JSON.stringify(scenario.body) });
    await page.goto(`${PROD_ORIGIN}/contact-us/`);
    await showQuoteSteps(page);
    await acceptAnalytics(page);
    await fillForm(page);
    await expect(page.locator('[data-form-feedback]').first()).toContainText(/rejected|unavailable|could not send|did not (?:accept|confirm)/i);
    expect(await operationsCopies(page)).toEqual([]);
    expect(new URL(page.url()).pathname).toBe('/contact-us/');
    const recorded = await events(page);
    expect(recorded.filter((item: any) => item.event === 'generate_lead')).toEqual([]);
    expect(recorded.filter((item: any) => item.event === 'moving_quote_error')).toHaveLength(1);
  });
}

test('malformed Web3Forms responses and network failures do not count as conversions', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await acceptAnalytics(page);
  await page.route(WEB3FORMS, route => route.fulfill({ status: 200, contentType: 'application/json', body: '{bad json' }));
  await fillForm(page);
  await expect(page.locator('[data-form-feedback]').first()).toContainText('unreadable response');
  expect((await events(page)).filter((item: any) => item.event === 'generate_lead')).toEqual([]);

  await page.unroute(WEB3FORMS);
  await page.route(WEB3FORMS, route => route.abort('failed'));
  await page.locator('form[data-quote-form="quote"] [name="message"]').fill('Second attempt after a failed provider request');
  await page.locator('form[data-quote-form="quote"] button[type="submit"]').first().click();
  const failure = page.locator('[data-form-feedback]').first();
  await expect(failure).toHaveClass(/is-error/);
  await expect(failure).toContainText(/Could not send|Load failed|NetworkError/i);
  await expect(page).toHaveURL(`${PROD_ORIGIN}/contact-us/`);
  await expect(page.locator('form[data-quote-form="quote"] button[type="submit"]').first()).toBeEnabled();
  expect((await events(page)).filter((item: any) => item.event === 'generate_lead')).toEqual([]);
  expect(await operationsCopies(page)).toEqual([]);
});

test('a hung Operations copy cannot delay confirmation with optional consent denied', async ({ page }) => {
  await mockWeb3Forms(page, { body: JSON.stringify({ success: true }) });
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.evaluate(() => sessionStorage.setItem('qa_hang', '1'));
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  expect(await operationsCopies(page)).toHaveLength(1);
  expect(await events(page)).toEqual([]);
});

test('each independent accepted submission is sent and emits its own conversion event with distinct internal ID', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => {
    requestCount++;
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.fulfill({ json: { success: true } });
  });
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await acceptAnalytics(page);
  const form = page.locator('form[data-quote-form="quote"]').first();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements) as HTMLInputElement[]) {
      if (!field.name || !field.required) continue;
      if (field.tagName === 'SELECT') (field as unknown as HTMLSelectElement).value = Array.from((field as unknown as HTMLSelectElement).options).find(option => option.value)?.value || '';
      else if (field.type === 'radio' || field.type === 'checkbox') field.checked = true;
      else if (field.type === 'email') field.value = 'qa@example.com';
      else if (field.type === 'tel') field.value = '0400000000';
      else if (field.type === 'date') field.value = '2027-01-01';
      else field.value = 'QA fixture';
    }
    element.requestSubmit();
    element.requestSubmit();
  });
  await expect.poll(() => requestCount).toBe(2);
  await expect.poll(async () => (await events(page)).filter((item: any) => item.event === 'generate_lead').length).toBe(2);
  const copies = await operationsCopies(page);
  expect(copies).toHaveLength(2);
  expect(copies[0].body.submission_id).toMatch(UUID_V4);
  expect(copies[1].body.submission_id).toMatch(UUID_V4);
  expect(copies[0].body.submission_id).not.toBe(copies[1].body.submission_id);
});

test('direct thank-you visits never establish a lead', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/thank-you/`);
  await showQuoteSteps(page);
  expect(await events(page)).toEqual([]);
  await page.reload();
  await showQuoteSteps(page);
  expect(await events(page)).toEqual([]);
});

test('consent defaults remain denied and GTM-N5B9KRS4 loads only after analytics acceptance while advertising stays denied', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await events(page)).toEqual([]);
  const consent = await page.evaluate(() => Array.from(window.dataLayer![0] as any));
  expect(consent).toEqual(['consent', 'default', {
    ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  await acceptAnalytics(page);
  expect(await page.locator(`script[src*="googletagmanager.com/gtm.js?id=${VERIFIED_GTM}"]`).count()).toBe(1);
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.analytics)).toBe(true);
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.advertising)).toBe(false);
});

test('consent choices are keyboard reachable and pass serious/critical axe checks', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await expect(page.getByRole('region', { name: 'Privacy preferences' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept analytics' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Reject optional' })).toBeFocused();
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const container = document.querySelector('[data-consent-banner]');
    const results = await (window as any).axe.run(container, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return results.violations.filter((item: any) => ['critical', 'serious'].includes(item.impact));
  });
  expect(violations).toEqual([]);
});

test('one GTM loader, consent defaults, delegated phone/email clicks and no whatsapp_click', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await page.locator('script[src*="gtag/js?id=AW-"]').count()).toBe(0);
  expect(await events(page)).toHaveLength(0);
  const consent = await page.evaluate(() => Array.from(window.dataLayer![0] as any));
  expect(consent).toEqual(['consent', 'default', {
    ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  await page.locator('a[href="tel:+61433819989"]').first().evaluate((anchor: HTMLAnchorElement) => {
    anchor.addEventListener('click', event => event.preventDefault());
    anchor.click();
  });
  expect(await events(page)).toHaveLength(0);
  await acceptAnalytics(page);
  expect(await page.locator(`script[src*="googletagmanager.com/gtm.js?id=${VERIFIED_GTM}"]`).count()).toBe(1);
  await page.evaluate(() => {
    const tel = document.querySelector('a[href="tel:+61433819989"]') as HTMLAnchorElement;
    tel.addEventListener('click', event => event.preventDefault());
    tel.click();
    const mail = document.querySelector('a[href^="mailto:"]') as HTMLAnchorElement;
    mail.addEventListener('click', event => event.preventDefault());
    mail.click();
    const wa = document.createElement('a');
    wa.href = 'https://wa.me/61433819989';
    wa.addEventListener('click', event => event.preventDefault());
    document.body.appendChild(wa);
    wa.click();
  });
  await expect.poll(async () => (await events(page)).filter((entry: any) => ['phone_click', 'email_click'].includes(entry.event)).map((entry: any) => entry.event)).toEqual(['phone_click', 'email_click']);
  expect((await events(page)).filter((entry: any) => entry.event === 'whatsapp_click')).toEqual([]);
  // No duplicate direct gtag event calls on moving pages.
  const directGaEvents = await page.evaluate(() => window.dataLayer!.filter((item: any) => item?.[0] === 'event'));
  expect(directGaEvents).toEqual([]);
});

test('consent choices persist, keep advertising denied, and can be revoked safely', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Set preferences' }).click();
  await page.locator('[data-consent-analytics]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  const updates = await page.evaluate(() => window.dataLayer!.filter(entry => entry[0] === 'consent').map(entry => Array.from(entry)));
  expect(updates.at(-1)).toEqual(['consent', 'update', {
    ad_storage: 'denied', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  expect(await page.locator(`script[src*="googletagmanager.com/gtm.js?id=${VERIFIED_GTM}"]`).count()).toBe(1);
  await page.reload();
  await showQuoteSteps(page);
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.analytics)).toBe(true);
  await expect(page.getByRole('button', { name: 'Privacy choices' })).toBeVisible();

  await Promise.all([
    page.waitForLoadState('load'),
    (async () => {
      await page.getByRole('button', { name: 'Privacy choices' }).click();
      await page.locator('[data-consent-analytics]').uncheck();
      await page.getByRole('button', { name: 'Save preferences' }).click();
    })(),
  ]);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.analytics)).toBe(false);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await page.evaluate(() => sessionStorage.getItem('zq_attribution_v7'))).toBeNull();
});

test('reject optional keeps all tag loaders blocked and stores the choice', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await page.locator('script[src*="connect.facebook.net"]').count()).toBe(0);
  await page.reload();
  await showQuoteSteps(page);
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.analytics)).toBe(false);
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.advertising)).toBe(false);
});

test('consent updates reach Google tags as gtag commands on accept and on revoke', async ({ page }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  const lastUpdate = () => page.evaluate(() => {
    const entry: any = window.dataLayer!.filter((item: any) => item?.[0] === 'consent' && item?.[1] === 'update').at(-1);
    return { shape: Object.prototype.toString.call(entry), state: entry?.[2] };
  });
  await acceptAnalytics(page);
  expect(await lastUpdate()).toEqual({
    shape: '[object Arguments]',
    state: { ad_storage: 'denied', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied' },
  });
  // Dirty form keeps the document in place so the synchronous update command is inspectable.
  await page.locator('form[data-quote-form="quote"] input[name="name"]').first().fill('QA fixture');
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').uncheck();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  expect(await lastUpdate()).toEqual({
    shape: '[object Arguments]',
    state: { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' },
  });
});

for (const scenario of [
  { choice: 'Accept analytics', name: 'is held briefly when analytics consent is granted', min: 350, max: 5000 },
  { choice: 'Reject optional', name: 'is not delayed when optional tracking is rejected', min: 0, max: 1000 },
]) {
  test(`the thank-you redirect ${scenario.name}`, async ({ page }) => {
    let confirmedAt = 0;
    let leftAt = 0;
    await page.route(WEB3FORMS, async route => {
      await route.fulfill({ json: { success: true } });
      confirmedAt = Date.now();
    });
    page.on('request', request => {
      if (!leftAt && request.isNavigationRequest() && new URL(request.url()).pathname === '/thank-you/') leftAt = Date.now();
    });
    await page.goto(`${PROD_ORIGIN}/contact-us/`);
    await showQuoteSteps(page);
    await page.getByRole('button', { name: scenario.choice }).click();
    await fillForm(page);
    await page.waitForURL('**/thank-you/');
    await showQuoteSteps(page);
    expect(leftAt - confirmedAt).toBeGreaterThanOrEqual(scenario.min);
    expect(leftAt - confirmedAt).toBeLessThan(scenario.max);
  });
}

test('revoking consent removes Google Analytics and Ads cookies', async ({ page, context }) => {
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await acceptAnalytics(page);
  await page.evaluate(() => {
    for (const name of ['_ga', '_ga_FIXTURE', '_gid', '_gcl_au', '_gcl_aw', 'unrelated_cookie']) document.cookie = `${name}=1; Path=/`;
  });
  await Promise.all([
    page.waitForLoadState('load'),
    (async () => {
      await page.getByRole('button', { name: 'Privacy choices' }).click();
      await page.locator('[data-consent-analytics]').setChecked(false);
      await page.getByRole('button', { name: 'Save preferences' }).click();
    })(),
  ]);
  const names = (await context.cookies(PROD_ORIGIN)).map(cookie => cookie.name).sort();
  expect(names.filter(name => !name.startsWith('zq_'))).toEqual(['unrelated_cookie']);
});

// Owner-approved amendment (AGENTS.md): after Web3Forms confirms success, that form ignores further submits until the
// thank-you navigation starts, for at most 2 seconds. Nothing changes before the provider responds.
test('a second click after a confirmed submission sends no second enquiry or conversion', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => { requestCount++; await route.fulfill({ json: { success: true } }); });
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await acceptAnalytics(page);
  await fillForm(page);
  await expect(page.locator('[data-form-feedback]').first()).toContainText('Request received');
  await page.locator('form[data-quote-form="quote"]').first().evaluate((form: HTMLFormElement) => form.requestSubmit());
  await page.waitForURL('**/thank-you/');
  await showQuoteSteps(page);
  expect(requestCount).toBe(1);
  expect((await events(page)).filter((item: any) => item.event === 'generate_lead')).toHaveLength(1);
});

test('the confirmed-submission window ends after 2 seconds', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => { requestCount++; await route.fulfill({ json: { success: true } }); });
  await page.route('**/thank-you/', route => route.fulfill({ status: 204 }));
  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await fillForm(page);
  await expect.poll(() => requestCount).toBe(1);
  const form = page.locator('form[data-quote-form="quote"]').first();
  await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
  await page.waitForTimeout(300);
  expect(requestCount).toBe(1);
  await page.waitForTimeout(2000);
  await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
  await expect.poll(() => requestCount).toBe(2);
});
