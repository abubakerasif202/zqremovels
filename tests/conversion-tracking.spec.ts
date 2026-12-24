import { test, expect, type Route } from '@playwright/test';
import { externalRequests } from './helpers/server';
import axe from 'axe-core';

const WEB3FORMS = 'https://api.web3forms.com/submit';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

test.beforeEach(async ({ page, baseURL }) => {
  // Analytics and all external delivery are blocked unless a test installs a mock route.
  await page.route(externalRequests(baseURL), route => route.abort());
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
        if (['zq_quote_submitted', 'generate_lead', 'phone_click', 'whatsapp_click', 'zq_quote_validation_error'].includes(item.event)) {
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

async function operationsCopies(page: import('@playwright/test').Page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_copies') || '[]'));
}

async function events(page: any) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_events') || '[]'));
}

async function acceptAll(page: any) {
  await page.getByRole('button', { name: 'Accept all' }).click();
}

async function fillForm(page: any) {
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

async function mockWeb3Forms(page: any, response: { status?: number; body: string }) {
  await page.route(WEB3FORMS, (route: Route) => route.fulfill({
    status: response.status ?? 200,
    contentType: 'application/json',
    body: response.body,
  }));
}

test('only provider-accepted Web3Forms responses emit the accepted conversion contract', async ({ page }) => {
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

  await page.goto('/contact-us/?gclid=qa-gclid&utm_source=google');
  await acceptAll(page);
  await expect(page.locator('form[data-quote-form="quote"] input[name="redirect"]')).toHaveValue('https://zqremovalsadelaide.com.au/thank-you/');
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  await expect.poll(async () => (await events(page)).filter((item: any) => item.event === 'zq_quote_submitted').length).toBe(1);

  expect(requestCount).toBe(1);
  expect(payload?.access_key).toBeTruthy();
  expect(payload?.email).toBe('qa@example.com');
  expect(payload?.gclid).toBe('qa-gclid');
  expect(payload?.utm_source).toBe('google');
  expect(payload?.source_page).toContain('/contact-us/?gclid=qa-gclid&utm_source=google');
  expect(payload?.redirect).toBeUndefined();
  expect(payload?.botcheck).toBeUndefined();
  const recorded = await events(page);
  const accepted = recorded.find((item: any) => item.event === 'zq_quote_submitted');
  expect(accepted).toMatchObject({ form_name: 'quote_form', submission_status: 'accepted' });
  expect(accepted.submission_id).toMatch(UUID_V4);
  const copies = await operationsCopies(page);
  expect(copies).toHaveLength(1);
  expect(copies[0]).toMatchObject({
    method: 'POST', keepalive: true, referrerPolicy: 'origin',
    body: { submission_id: accepted.submission_id, source_page: '/contact-us/', email: 'qa@example.com' },
  });
  expect(JSON.stringify(copies)).not.toMatch(/access_key|gclid|utm_|qa-gclid|subject|redirect_url/);
  expect(recorded.filter((item: any) => item.event === 'generate_lead')).toHaveLength(1);
  expect(JSON.stringify(recorded)).not.toMatch(/qa@example|0400000000|QA fixture/);
});

test('native required-field validation prevents any Web3Forms request', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => {
    requestCount++;
    await route.fulfill({ json: { success: true } });
  });
  await page.goto('/contact-us/');
  await page.locator('form[data-quote-form="quote"] button[type="submit"]').first().click();
  expect(requestCount).toBe(0);
  expect(await events(page)).toEqual([]);
});

test('a rejected quote submit reports one field name with consent and nothing without it', async ({ page }) => {
  await page.route(WEB3FORMS, route => route.fulfill({ json: { success: true } }));
  await page.goto('/contact-us/');
  const submit = page.locator('form[data-quote-form="quote"] button[type="submit"]').first();
  await submit.click();
  expect(await events(page)).toEqual([]);

  await acceptAll(page);
  await submit.click();
  await expect.poll(async () => (await events(page)).length).toBe(1);
  await submit.click();
  await expect.poll(async () => (await events(page)).length).toBe(2);
  const recorded = await events(page);
  for (const item of recorded) {
    expect(item).toMatchObject({ event: 'zq_quote_validation_error', form_name: 'quote_form' });
    expect(item.reason).toMatch(/^[a-z][a-z0-9_]*$/);
  }
  expect(await page.evaluate(() => location.pathname)).toBe('/contact-us/');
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
    await page.goto('/contact-us/');
    await acceptAll(page);
    await fillForm(page);
    await expect(page.locator('[data-form-feedback]').first()).toContainText(/rejected|unavailable|could not send|did not (?:accept|confirm)/i);
    expect(await operationsCopies(page)).toEqual([]);
    expect(new URL(page.url()).pathname).toBe('/contact-us/');
    expect(await events(page)).toEqual([]);
  });
}

test('malformed Web3Forms responses and network failures do not count as conversions', async ({ page }) => {
  await page.goto('/contact-us/');
  await acceptAll(page);
  await page.route(WEB3FORMS, route => route.fulfill({ status: 200, contentType: 'application/json', body: '{bad json' }));
  await fillForm(page);
  await expect(page.locator('[data-form-feedback]').first()).toContainText('unreadable response');
  expect(await events(page)).toEqual([]);

  await page.unroute(WEB3FORMS);
  await page.route(WEB3FORMS, route => route.abort('failed'));
  await page.locator('form[data-quote-form="quote"] [name="message"]').fill('Second attempt after a failed provider request');
  await page.locator('form[data-quote-form="quote"] button[type="submit"]').first().click();
  const failure = page.locator('[data-form-feedback]').first();
  await expect(failure).toHaveClass(/is-error/);
  await expect(failure).toContainText(/Could not send|Load failed|NetworkError/i);
  await expect(page).toHaveURL('/contact-us/');
  await expect(page.locator('form[data-quote-form="quote"] button[type="submit"]').first()).toBeEnabled();
  expect(await events(page)).toEqual([]);
  expect(await operationsCopies(page)).toEqual([]);
});

test('a hung Operations copy cannot delay confirmation with optional consent denied', async ({ page }) => {
  await mockWeb3Forms(page, { body: JSON.stringify({ success: true }) });
  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.evaluate(() => sessionStorage.setItem('qa_hang', '1'));
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  expect(await operationsCopies(page)).toHaveLength(1);
  expect(await events(page)).toEqual([]);
});

test('each independent accepted submission is sent and receives its own conversion ID', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => {
    requestCount++;
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.fulfill({ json: { success: true } });
  });
  await page.goto('/contact-us/');
  await acceptAll(page);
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
  await expect.poll(async () => (await events(page)).filter((item: any) => item.event === 'zq_quote_submitted').length).toBe(2);
  const accepted = (await events(page)).filter((item: any) => item.event === 'zq_quote_submitted');
  expect(accepted[0].submission_id).toMatch(UUID_V4);
  expect(accepted[1].submission_id).toMatch(UUID_V4);
  expect(accepted[0].submission_id).not.toBe(accepted[1].submission_id);
});

test('direct thank-you visits never establish a lead', async ({ page }) => {
  await page.goto('/thank-you/');
  expect(await events(page)).toEqual([]);
  await page.reload();
  expect(await events(page)).toEqual([]);
});

test('consent defaults remain denied and optional tag loaders wait for acceptance', async ({ page }) => {
  await page.goto('/contact-us/');
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await events(page)).toEqual([]);
  const consent = await page.evaluate(() => Array.from(window.dataLayer![0] as any));
  expect(consent).toEqual(['consent', 'default', {
    ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  await acceptAll(page);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(1);
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.advertising)).toBe(true);
});

test('consent choices are keyboard reachable and pass serious/critical axe checks', async ({ page }) => {
  await page.goto('/contact-us/');
  await expect(page.getByRole('region', { name: 'Privacy preferences' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept all' })).toBeFocused();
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

test('one GTM loader, consent defaults, delegated contacts and history navigation', async ({ page }) => {
  await page.goto('/contact-us/');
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
  await acceptAll(page);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(1);
  await page.locator('a[href="tel:+61433819989"]').first().evaluate((anchor: HTMLAnchorElement) => {
    anchor.addEventListener('click', event => event.preventDefault());
    anchor.click();
  });
  // No production WhatsApp CTA exists. Exercise the delegated handler with a fixture.
  await page.evaluate(() => {
    history.pushState({}, '', '/contact-us/?email=private@example.com');
    const a = document.createElement('a');
    a.href = 'https://wa.me/61433819989';
    a.dataset.leadLocation = 'qa_fixture';
    a.addEventListener('click', event => event.preventDefault());
    document.body.appendChild(a);
    a.click();
  });
  await expect.poll(async () => (await events(page)).map((entry: any) => entry.event)).toEqual(['phone_click', 'whatsapp_click']);
  const recorded = await events(page);
  expect(recorded[1]).toEqual({ event: 'whatsapp_click', contact_method: 'whatsapp', link_location: 'qa_fixture', page_path: '/contact-us/' });
  expect(JSON.stringify(recorded)).not.toContain('private@example.com');
});

test('consent choices persist, support partial grants and can be revoked', async ({ page }) => {
  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Set preferences' }).click();
  await page.locator('[data-consent-analytics]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  let updates = await page.evaluate(() => window.dataLayer!.filter(entry => entry[0] === 'consent').map(entry => Array.from(entry)));
  expect(updates.at(-1)).toEqual(['consent', 'update', {
    ad_storage: 'denied', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(1);
  await page.reload();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.analytics)).toBe(true);
  await expect(page.getByRole('button', { name: 'Privacy choices' })).toBeVisible();
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').uncheck();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  updates = await page.evaluate(() => window.dataLayer!.filter(entry => entry[0] === 'consent').map(entry => Array.from(entry)));
  expect(updates.at(-1)).toEqual(['consent', 'update', {
    ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  expect(await page.evaluate(() => sessionStorage.getItem('zq_attribution_v7'))).toBeNull();
});

test('reject optional keeps all tag loaders blocked and stores the choice', async ({ page }) => {
  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  expect(await page.locator('script[src*="googletagmanager.com/gtm.js"]').count()).toBe(0);
  expect(await page.locator('script[src*="connect.facebook.net"]').count()).toBe(0);
  await page.reload();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate(() => (window as any).__zqConsentChoice?.advertising)).toBe(false);
});

test('CMP late-choice hook captures grants and clears revoked attribution',async({page})=>{
  await page.goto('/contact-us/?gclid=fixture-click&gbraid=fixture-gbraid&wbraid=fixture-wbraid&utm_campaign=fixture');
  expect(await page.evaluate(()=>sessionStorage.getItem('zq_attribution_v7'))).toBeNull();
  await page.getByRole('button', { name: 'Accept all' }).click();
  const attribution=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('zq_attribution_v7')||'{}'));
  expect(attribution.gbraid).toBe('fixture-gbraid');expect(attribution.wbraid).toBe('fixture-wbraid');
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').uncheck();
  await page.locator('[data-consent-advertising]').uncheck();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  expect(await page.evaluate(()=>sessionStorage.getItem('zq_attribution_v7'))).toBeNull();
  await expect(page.locator('input[name="gclid"]').first()).toHaveValue('');
  expect(await events(page)).toHaveLength(0);
});

// Google's tag runtime only honours consent commands pushed as an `arguments` object (what gtag() pushes);
// a plain array is silently ignored, so same-page accept and revoke never reached the Google tags.
test('consent updates reach Google tags as gtag commands on accept and on revoke', async ({ page }) => {
  await page.goto('/contact-us/');
  const lastUpdate = () => page.evaluate(() => {
    const entry: any = window.dataLayer!.filter((item: any) => item?.[0] === 'consent' && item?.[1] === 'update').at(-1);
    return { shape: Object.prototype.toString.call(entry), state: entry?.[2] };
  });
  await acceptAll(page);
  expect(await lastUpdate()).toEqual({ shape: '[object Arguments]', state: {
    ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted',
  } });
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').uncheck();
  await page.locator('[data-consent-advertising]').uncheck();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  expect(await lastUpdate()).toEqual({ shape: '[object Arguments]', state: {
    ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  } });
});

// The Google Ads tag sends its conversion request after the data layer callback has already fired, so leaving
// the page as soon as the callback runs cancels it. With consent the redirect is held; without it, it is not.
for (const scenario of [
  { choice: 'Accept all', name: 'is held long enough for the conversion request when tracking is allowed', min: 1400, max: 6000 },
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
    await page.goto('/contact-us/');
    await page.getByRole('button', { name: scenario.choice }).click();
    // A data layer that acknowledges immediately, as the live container does before its Ads tag has sent anything.
    await page.evaluate(() => {
      const layer: any = window.dataLayer;
      const push = layer.push.bind(layer);
      layer.push = (...items: any[]) => {
        const result = push(...items);
        for (const item of items) if (typeof item?.eventCallback === 'function') setTimeout(item.eventCallback, 20);
        return result;
      };
    });
    await fillForm(page);
    await page.waitForURL('**/thank-you/');
    expect(leftAt - confirmedAt).toBeGreaterThanOrEqual(scenario.min);
    expect(leftAt - confirmedAt).toBeLessThan(scenario.max);
  });
}

// The live GTM container has no tag for phone or email clicks, so GA4 only receives them through gtag.
test('phone and email clicks are sent to GA4 once each, and only with analytics consent', async ({ page }) => {
  await page.goto('/contact-us/');
  // Production sets the GA4 ID at build time; test builds have none, so provide one with the same gtag shim.
  await page.evaluate(() => {
    const win = window as any;
    win.__analyticsConfig.gaMeasurementId ||= 'G-FIXTURE0000';
    win.gtag ||= function () { win.dataLayer.push(arguments); };
  });
  await page.evaluate(() => document.addEventListener('click', event => {
    if ((event.target as Element).closest('a[href^="tel:"],a[href^="mailto:"]')) event.preventDefault();
  }));
  const clickBoth = () => page.evaluate(() => {
    for (const selector of ['a[href^="tel:"]', 'a[href^="mailto:"]']) document.querySelector<HTMLAnchorElement>(selector)!.click();
  });
  const gaEvents = () => page.evaluate(() => window.dataLayer!
    .filter((item: any) => item?.[0] === 'event' && ['phone_click', 'email_click'].includes(item?.[1]))
    .map((item: any) => ({ name: item[1], sendTo: item[2]?.send_to })));

  await page.getByRole('button', { name: 'Set preferences' }).click();
  await page.locator('[data-consent-advertising]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await clickBoth();
  await page.waitForTimeout(500);
  expect(await gaEvents()).toEqual([]);

  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await clickBoth();
  await expect.poll(async () => (await gaEvents()).length).toBe(2);
  await page.waitForTimeout(500);
  const measurementId = await page.evaluate(() => (window as any).__analyticsConfig.gaMeasurementId);
  expect(await gaEvents()).toEqual([{ name: 'phone_click', sendTo: measurementId }, { name: 'email_click', sendTo: measurementId }]);
});

// The live GTM container forwards only the Ads conversion, so the accepted lead reaches GA4 through gtag.
test('an accepted quote sends one generate_lead event to GA4, and none without analytics consent', async ({ page }) => {
  await page.addInitScript(() => {
    const layer = window.dataLayer as any;
    const push = layer.push;
    layer.push = (...items: any[]) => {
      for (const item of items) {
        if (item?.[0] === 'event' && item?.[1] === 'generate_lead') {
          const sent = JSON.parse(sessionStorage.getItem('qa_ga4') || '[]');
          sent.push({ ...item[2] });
          sessionStorage.setItem('qa_ga4', JSON.stringify(sent));
        }
      }
      return push(...items);
    };
  });
  const ga4Leads = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('qa_ga4') || '[]'));
  const withGtag = () => page.evaluate(() => {
    const win = window as any;
    win.__analyticsConfig.gaMeasurementId ||= 'G-FIXTURE0000';
    win.gtag ||= function () { win.dataLayer.push(arguments); };
  });
  await mockWeb3Forms(page, { body: JSON.stringify({ success: true }) });

  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Set preferences' }).click();
  await page.locator('[data-consent-advertising]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await withGtag();
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  expect(await ga4Leads()).toEqual([]);
  expect((await events(page)).filter((item: any) => item.event === 'zq_quote_submitted')).toHaveLength(1);

  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await page.locator('[data-consent-analytics]').check();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await withGtag();
  await fillForm(page);
  await page.waitForURL('**/thank-you/');
  await page.reload();
  const leads = await ga4Leads();
  expect(leads).toHaveLength(1);
  expect(leads[0]).toMatchObject({ lead_type: 'removal_quote', form_name: 'quote_form', send_to: 'G-FIXTURE0000' });
  expect(leads[0].lead_id).toMatch(UUID_V4);
  expect(JSON.stringify(leads)).not.toMatch(/qa@example|0400000000|QA fixture/);
});

for (const path of ['/contact-us/', '/']) {
  test(`gbraid and wbraid reach the enquiry as their own fields from ${path}`, async ({ page }) => {
    let payload: Record<string, unknown> | undefined;
    await page.route(WEB3FORMS, async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
    });
    await page.goto(`${path}?gbraid=fixture-gbraid&wbraid=fixture-wbraid`);
    await acceptAll(page);
    // The homepage has no form of its own: the click ids must survive the hand-off to the contact page.
    if (path === '/') {
      await page.locator('.zqh-hero a[href="/contact-us/#quote-form"]').first().click();
      await page.waitForURL('**/contact-us/#quote-form');
    }
    await fillForm(page);
    await expect.poll(() => payload?.gbraid).toBe('fixture-gbraid');
    expect(payload?.wbraid).toBe('fixture-wbraid');
  });
}

test('revoking consent removes the Google Analytics and Ads cookies', async ({ page, context }) => {
  await page.goto('/contact-us/');
  await acceptAll(page);
  await page.evaluate(() => {
    for (const name of ['_ga', '_ga_FIXTURE', '_gcl_au', '_gcl_aw', 'unrelated_cookie']) document.cookie = `${name}=1; Path=/`;
  });
  const names = async () => (await context.cookies()).map(cookie => cookie.name).sort();
  const save = async (analytics: boolean, advertising: boolean) => {
    await page.getByRole('button', { name: 'Privacy choices' }).click();
    await page.locator('[data-consent-analytics]').setChecked(analytics);
    await page.locator('[data-consent-advertising]').setChecked(advertising);
    await page.getByRole('button', { name: 'Save preferences' }).click();
  };
  await save(true, false);
  expect((await names()).filter(name => !name.startsWith('zq_'))).toEqual(['_ga', '_ga_FIXTURE', 'unrelated_cookie']);
  await save(false, false);
  expect((await names()).filter(name => !name.startsWith('zq_'))).toEqual(['unrelated_cookie']);
});

test('campaign attribution survives a multi-page enquiry journey after consent', async ({ page }) => {
  let payload: Record<string, unknown> | undefined;
  await page.route(WEB3FORMS, async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
  });
  await page.goto('/?utm_source=google&utm_campaign=journey&gclid=journey-gclid');
  await acceptAll(page);
  await page.goto('/removalists-adelaide-prices/');
  await page.goto('/contact-us/');
  await fillForm(page);
  await expect.poll(() => payload?.gclid).toBe('journey-gclid');
  expect(payload?.utm_source).toBe('google');
  expect(payload?.utm_campaign).toBe('journey');
  expect(String(payload?.landing_page)).toContain('gclid=journey-gclid');
});

// Owner-approved amendment (AGENTS.md): after Web3Forms confirms success, that form ignores further submits until the
// thank-you navigation starts, for at most 2 seconds. Nothing changes before the provider responds.
test('a second click after a confirmed submission sends no second enquiry or conversion', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => { requestCount++; await route.fulfill({ json: { success: true } }); });
  await page.goto('/contact-us/');
  await acceptAll(page);
  await fillForm(page);
  await expect(page.locator('[data-form-feedback]').first()).toContainText('Request received');
  await page.locator('form[data-quote-form="quote"]').first().evaluate((form: HTMLFormElement) => form.requestSubmit());
  await page.waitForURL('**/thank-you/');
  expect(requestCount).toBe(1);
  expect((await events(page)).filter((item: any) => item.event === 'zq_quote_submitted')).toHaveLength(1);
});

test('the confirmed-submission window ends after 2 seconds', async ({ page }) => {
  let requestCount = 0;
  await page.route(WEB3FORMS, async route => { requestCount++; await route.fulfill({ json: { success: true } }); });
  // Keep the page open so the form is still there when the window ends.
  await page.route('**/thank-you/', route => route.fulfill({ status: 204 }));
  await page.goto('/contact-us/');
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
