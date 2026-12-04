import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const overflow = () => document.documentElement.scrollWidth > window.innerWidth;

async function openClearanceNavigation(page: Page) {
  if ((page.viewportSize()?.width ?? 0) < 1101) {
    await page.locator('.mobile-menu-trigger').click();
  } else {
    await page.locator('.desktop-nav .clearance-nav summary').click();
  }
  return page.locator('.clearance-nav:visible');
}

async function clearanceAccessibility(page: Page) {
  await page.addScriptTag({ content: axe });
  return page.evaluate(async () => {
    const checker = (window as unknown as { axe: {
      run: (options: object) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }>;
    } }).axe;
    const { violations } = await checker.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return violations.map(item => ({ rule: item.id, elements: item.nodes.map(node => node.target) }));
  });
}

test.describe('mobile sticky actions', () => {
  test.skip(({ viewport }) => !viewport || viewport.width > 672, 'The sticky actions only appear on mobile.');

  test('leave keyboard-focused links visible', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit' && process.platform === 'win32',
      'Windows WebKit does not tab to links; focus visibility is checked separately.');
    for (const route of ['/property-clearance-adelaide/', '/clearance-partnerships/']) {
      await page.goto(route);
      const actions = page.getByRole('region', { name: 'Quick actions' });
      await expect(actions).toBeVisible();
      const tabStops = await page.locator('a[href], summary').count();
      const obscuredLinks = [];
      let inspectedLinks = 0;
      for (let index = 0; index < tabStops; index += 1) {
        await page.keyboard.press('Tab');
        const focusedLink = await actions.evaluate(bar => {
          const link = document.activeElement;
          if (!link?.matches('main a[href], footer a[href]')) return null;
          const { left, right, top, bottom } = link.getBoundingClientRect();
          const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
          return { name: link.textContent?.trim(), obscured: !hit || bar.contains(hit) };
        });
        if (!focusedLink) continue;
        inspectedLinks += 1;
        if (focusedLink.obscured) obscuredLinks.push(focusedLink.name);
      }
      expect(inspectedLinks, route).toBeGreaterThan(0);
      expect(obscuredLinks, route).toEqual([]);
    }
  });

  test('Windows WebKit keeps explicitly focused links clear of sticky actions', async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit' || process.platform !== 'win32', 'Windows WebKit only.');
    for (const route of ['/property-clearance-adelaide/', '/clearance-partnerships/']) {
      await page.goto(route);
      const actions = page.getByRole('region', { name: 'Quick actions' });
      await expect(actions).toBeVisible();
      const links = await page.locator('main a[href]:visible, footer a[href]:visible').all();
      expect(links.length, route).toBeGreaterThan(0);
      for (const link of links) {
        await link.focus();
        await expect(link).toBeFocused();
        await expect.poll(() => link.evaluate(element => {
          const rect = element.getClientRects()[0];
          if (!rect) return false;
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          return !!hit && element.contains(hit);
        }), { message: route + ' — ' + await link.innerText() }).toBe(true);
      }
    }
  });
});

test('review hub is accessible, noindex and isolated from moving conversions', async ({ page }, info) => {
  const response = await page.goto('/property-clearance-adelaide/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('House Clearance Adelaide');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://zqremovalsadelaide.com.au/property-clearance-adelaide/');
  await expect(page.locator('a[data-lead-event]')).toHaveCount(0);
  await expect(page.locator('script[src^="/site.js"]')).toHaveCount(0);
  await expect(page.locator('header.zq-site-navigation')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.locator('.clearance-header, .clearance-footer')).toHaveCount(0);
  await expect(page.getByText(/written fixed-price quote/)).toBeVisible();
  await expect(page.getByText(/written hourly-rate quote/)).toHaveCount(0);
  await page.getByText('How is a fixed price worked out?', { exact: true }).click();
  await expect(page.getByText(/The amount is based on the agreed clearance scope/)).toBeVisible();
  expect(await page.evaluate(overflow)).toBe(false);
  if (page.viewportSize()?.width === 320) {
    const nav = await openClearanceNavigation(page);
    await expect(nav.getByRole('link', { name: 'All clearance services', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Home', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.mobile-menu-trigger')).toBeFocused();
    await expect(nav).toHaveCount(0);
  }
  expect(await page.locator('.clearance-main > .clearance-section').first().evaluate(section => parseFloat(getComputedStyle(section).paddingTop))).toBeGreaterThanOrEqual(32);
  expect(await clearanceAccessibility(page)).toEqual([]);
  if (process.env.ZQ_CLEARANCE_SCREENSHOTS) {
    await page.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-hub.png`), fullPage: true });
  }
});

test('the single assessment brief has a phone alternative and sends no preview enquiry', async ({ page }, info) => {
  const outbound: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/api/clearance-enquiry')) outbound.push(request.method());
  });
  await page.goto('/get-clearance-quote/');
  await expect(page.getByRole('link', { name: /Prefer to talk/ })).toHaveAttribute('href', 'tel:+61433819989');
  await expect(page.getByRole('combobox', { name: 'Clearance type' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Clearance type' }).selectOption('estate');
  await page.getByRole('combobox', { name: 'Approximate property size' }).selectOption('unsure');
  for (const name of ['name', 'phone', 'email', 'suburb', 'notes', 'requiredDate']) {
    await expect(page.locator(`[name="${name}"]`)).toBeDisabled();
  }
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.locator('[data-clearance-submit]')).toBeDisabled();
  await expect(page.locator('[data-clearance-submit]')).toBeHidden();
  await page.locator('[data-clearance-enquiry]').evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(await page.evaluate(overflow)).toBe(false);
  expect(outbound).toEqual([]);
  if (process.env.ZQ_CLEARANCE_SCREENSHOTS) {
    await page.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-review.png`), fullPage: true });
  }
});

async function markMockIntake(page: Page) {
  await page.route('**/get-clearance-quote/**', async route => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace('data-clearance-enquiry method', 'data-clearance-enquiry data-clearance-live method'),
    });
  });
}

async function openMockIntake(page: Page, service = 'estate') {
  await markMockIntake(page);
  await page.goto('/get-clearance-quote/?service=' + service);
  await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue(service);
  await page.getByRole('combobox', { name: 'Approximate property size' }).selectOption('2-bedrooms');
  await page.getByRole('textbox', { name: 'Property suburb' }).fill('Adelaide');
  await page.getByRole('textbox', { name: 'Brief description' }).fill('Please assess the furniture left after keepsakes are collected.');
  await page.getByRole('textbox', { name: 'Full name' }).fill('Fixture Customer');
  await page.getByRole('textbox', { name: 'Phone number' }).fill('0400000000');
  await page.getByRole('textbox', { name: 'Email address' }).fill('fixture@example.test');
  await page.getByRole('checkbox', { name: /I agree that ZQ/ }).check();
}

test('clearance links select the requested service and invalid parameters fall back to a blank choice', async ({ page }) => {
  for (const [slug, service] of [
    ['property-clearance-adelaide', 'full'],
    ['deceased-estate-clearance-adelaide', 'estate'],
    ['downsizing-services-adelaide', 'downsizing'],
    ['furniture-disposal-adelaide', 'furniture'],
    ['garage-clearance-adelaide', 'garage-shed'],
    ['rubbish-removal-adelaide', 'rubbish'],
    ['rental-property-clearance-adelaide', 'rental'],
    ['commercial-clearance-adelaide', 'commercial'],
    ['pre-sale-property-clearance-adelaide', 'pre-sale'],
  ]) {
    await page.goto('/' + slug + '/');
    const href = '/get-clearance-quote/?service=' + service;
    await expect(page.locator('main .clearance-hero').getByRole('link', { name: 'View the enquiry walkthrough' })).toHaveAttribute('href', href);
    await page.goto(href);
    await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue(service);
  }
  for (const query of ['', '?service=unknown', '?service=estate&service=rubbish']) {
    await page.goto('/get-clearance-quote/' + query);
    await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue('');
  }
});

test('a field error preserves the service choice and the corrected enquiry can be accepted', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/clearance-enquiry/', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { status: 'ready' } });
    const body = route.request().postDataJSON();
    expect(body.service).toBe('rubbish');
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 400, json: { status: 'invalid', field: 'suburb' } });
    return route.fulfill({ status: 201, json: { status: 'accepted', submissionId: body.submissionId } });
  });
  await openMockIntake(page, 'rubbish');
  const submit = page.locator('[data-clearance-submit]');
  await submit.click();
  await expect(page.getByRole('textbox', { name: 'Property suburb' })).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue('rubbish');
  await expect(page.getByRole('textbox', { name: 'Brief description' })).not.toHaveValue('');
  await page.getByRole('textbox', { name: 'Property suburb' }).fill('North Adelaide');
  await submit.click();
  await expect(page.getByRole('heading', { name: 'Clearance enquiry received' })).toBeVisible();
  expect(attempts).toBe(2);
});

test('an unavailable intake leaves a clear phone alternative and hides submission', async ({ page }) => {
  await markMockIntake(page);
  await page.route('**/api/clearance-enquiry/', route => route.fulfill({ status: 503, json: { status: 'unavailable' } }));
  await page.goto('/get-clearance-quote/');
  await expect(page.getByText(/Online enquiries are temporarily unavailable/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Prefer to talk/ })).toBeVisible();
  await expect(page.locator('form[data-clearance-enquiry]')).toBeHidden();
});

test('home preview adds clearance navigation and four cards while keeping the moving offer', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/removalists/i);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  const section = page.locator('#property-clearance');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(/Complete Property Clearance in Adelaide/);
  await expect(section.getByText(/written fixed-price quotation/)).toBeVisible();
  await expect(section.getByText(/hourly-rate quotation/)).toHaveCount(0);
  await expect(section.locator('a[data-lead-event]')).toHaveCount(0);
  await expect(section.getByRole('heading', { level: 3 })).toHaveCount(4);
  await expect(section.getByRole('link', { name: 'Preview the clearance enquiry' })).toHaveAttribute('href', '/get-clearance-quote/');
  const nav = await openClearanceNavigation(page);
  await expect(nav.getByRole('link')).toHaveCount(12);
  await expect(nav.locator('a[href="/property-clearance-adelaide/"]')).toHaveCount(1);
  await expect(nav.locator('a[href="/house-clearance-adelaide/"]')).toHaveCount(0);
  for (const slug of ['rubbish-removal-adelaide', 'rental-property-clearance-adelaide', 'commercial-clearance-adelaide', 'pre-sale-property-clearance-adelaide']) {
    await expect(nav.locator(`a[href="/${slug}/"]`)).toBeVisible();
  }
  await expect(nav.getByRole('link', { name: 'Partial Property Clearances' })).toHaveAttribute('href', '/property-clearance-adelaide/#partial-clearance');
  // Measure both the header on this viewport and the clearance section.
  expect(await page.evaluate(overflow)).toBe(false);
  if (process.env.ZQ_CLEARANCE_SCREENSHOTS && ['chromium-375', 'chromium-desktop'].includes(info.project.name)) {
    await nav.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-navigation.png`) });
    await section.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-home-section.png`) });
  }
});

test('mock intake honours both Retry-After formats and keeps the same enquiry after a network failure', async ({ page }) => {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1_000));
  await page.addInitScript(() => {
    window.addEventListener('zq:clearance-event', () => {
      document.documentElement.dataset.clearanceEventObserved = 'yes';
    });
  });
  const submissions: Array<{ submissionId: string }> = [];
  let releaseFirstResponse!: () => void;
  const firstResponse = new Promise<void>(resolve => { releaseFirstResponse = resolve; });
  await page.route('**/api/clearance-enquiry/', async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ status: 200, json: { status: 'ready' } });
    }
    const body = route.request().postDataJSON();
    submissions.push(body);
    switch (submissions.length) {
      case 1:
        await firstResponse;
        return route.fulfill({ status: 503, headers: { 'Retry-After': '6' }, json: { status: 'pending', submissionId: body.submissionId } });
      case 2:
        return route.fulfill({ status: 429, headers: { 'Retry-After': 'Thu, 01 Jan 2026 00:00:13 GMT' }, json: { status: 'limited' } });
      case 3:
        return route.abort('failed');
      default:
        return route.fulfill({ status: 200, json: { status: 'duplicate', submissionId: body.submissionId } });
    }
  });
  await openMockIntake(page);
  const form = page.locator('[data-clearance-enquiry]');
  const button = form.locator('[data-clearance-submit]');
  const fields = form.getByRole('textbox', { name: 'Email address' });
  const status = form.locator('[data-clearance-status]');
  const forceSubmit = () => form.evaluate((element: HTMLFormElement) => element.requestSubmit());

  await button.click();
  try {
    await expect.poll(() => submissions.length).toBe(1);
    await expect(button).toBeDisabled();
    await forceSubmit();
    expect(submissions).toHaveLength(1);
  } finally {
    releaseFirstResponse();
  }

  for (const expectedCalls of [1, 2]) {
    await expect(status).toContainText(/could not verify receipt|too many attempts/i);
    await expect(status).toBeFocused();
    await expect(button).toBeDisabled();
    await expect(fields).toBeDisabled();
    await expect(page.getByRole('heading', { name: 'Clearance enquiry received' })).toBeHidden();
    await page.clock.runFor(5_000);
    await forceSubmit();
    expect(submissions).toHaveLength(expectedCalls);
    await expect(button).toBeDisabled();
    await page.clock.runFor(1_100);
    await expect(button).toBeEnabled();
    await expect(status).toContainText(/retry the same enquiry now/i);
    await button.click();
  }

  await expect(status).toContainText(/could not verify receipt/i);
  await expect(button).toBeDisabled();
  await page.clock.runFor(2_100);
  await expect(button).toBeEnabled();
  await button.click();

  await expect(page.getByRole('heading', { name: 'Clearance enquiry received' })).toBeVisible();
  expect(submissions).toHaveLength(4);
  await expect(page.locator('[data-clearance-event-observed]')).toHaveCount(0);
  expect(submissions[0].submissionId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  for (const submission of submissions) expect(submission).toEqual(submissions[0]);
});

test('all clearance routes remain usable, canonical and noindex at representative sizes', async ({ page }, info) => {
  test.skip(!['chromium-375', 'chromium-desktop'].includes(info.project.name), 'Representative mobile and desktop sizes');
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith('http://127.0.0.1:3117/') && response.status() >= 400) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto('/clearance-partnerships/');
  await page.getByRole('link', { name: 'View the referral walkthrough' }).first().click();
  await expect(page).toHaveURL(/\?intent=partner$/);
  await expect(page.getByRole('combobox', { name: 'Referrer role' })).toBeVisible();
  await expect(page.locator('[name="email"]')).toBeDisabled();
  const slugs = [
    'property-clearance-adelaide', 'deceased-estate-clearance-adelaide',
    'downsizing-services-adelaide', 'furniture-disposal-adelaide', 'garage-clearance-adelaide',
    'rental-property-clearance-adelaide', 'commercial-clearance-adelaide', 'rubbish-removal-adelaide',
    'pre-sale-property-clearance-adelaide', 'house-clearance-prices-adelaide', 'clearance-restricted-items',
    'clearance-partnerships', 'get-clearance-quote',
  ];
  for (const slug of slugs) {
    await test.step(slug, async () => {
      const route = '/' + slug + '/';
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('header.zq-site-navigation')).toHaveCount(1);
      await expect(page.getByRole('contentinfo')).toHaveCount(1);
      const clearanceNav = await openClearanceNavigation(page);
      await expect(clearanceNav.getByRole('link', { name: 'All clearance services', exact: true }))
        .toHaveAttribute('href', '/property-clearance-adelaide/');
      await page.keyboard.press('Escape');
      const quickActions = page.getByRole('region', { name: 'Quick actions' });
      if (slug === 'clearance-partnerships') {
        const referralLink = page.getByRole('main').getByRole('link', { name: 'View the referral walkthrough' }).first();
        await expect(referralLink).toBeVisible();
        await expect(referralLink).toHaveAttribute('href', '/get-clearance-quote/?intent=partner');
        if (info.project.name === 'chromium-375') {
          await expect(quickActions.getByRole('link', { name: 'Referral walkthrough' }))
            .toHaveAttribute('href', '/get-clearance-quote/?intent=partner');
        }
      } else if (slug === 'get-clearance-quote') {
        await expect(page.getByRole('heading', { name: 'Your clearance brief' })).toBeVisible();
        await expect(page.getByRole('link', { name: /Prefer to talk/ })).toBeVisible();
        await expect(quickActions).toHaveCount(0);
      } else {
        await expect(page.locator('a[href^="/get-clearance-quote/"]:visible').first()).toBeVisible();
      }
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://zqremovalsadelaide.com.au' + route);
      expect(await page.evaluate(overflow), 'horizontal overflow on ' + route).toBe(false);
      await expect(page.locator('main img:not([alt])')).toHaveCount(0);
      const levels = await page.locator('main :is(h1,h2,h3,h4,h5,h6)').evaluateAll(
        headings => headings.map(heading => Number(heading.tagName[1])),
      );
      expect(levels[0]).toBe(1);
      expect(levels.filter(level => level === 1)).toHaveLength(1);
      expect(levels.every((level, index) => index === 0 || level <= levels[index - 1] + 1)).toBe(true);
      await page.locator('details[data-clearance-faq]').evaluateAll(details =>
        details.forEach(item => { (item as HTMLDetailsElement).open = true; }),
      );
      expect(await clearanceAccessibility(page)).toEqual([]);
      expect(errors).toEqual([]);
      if (process.env.ZQ_CLEARANCE_SCREENSHOTS) {
        await page.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, info.project.name + '-' + slug + '.png'), fullPage: true });
      }
    });
  }
});
