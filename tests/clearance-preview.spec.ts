import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { externalRequests } from './helpers/server';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), route => route.abort());
});

test.afterEach(async ({ page }) => {
  // Release intercepted route handlers cleanly so WebKit workers never hang at teardown.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const overflow = () => document.documentElement.scrollWidth > window.innerWidth;

async function openClearanceNavigation(page: Page) {
  if ((page.viewportSize()?.width ?? 0) <= 1100) {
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
      // Located by id: the bar now hides while the hero buttons are on screen.
      const actions = page.locator('#sticky-cta');
      await expect(actions).toBeAttached();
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
  await expect(page.locator('.clearance-hero .zqh-lead')).toContainText(/written fixed-price quote/);
  const serviceComparison = page.getByRole('region', { name: 'Comparison of moving and clearance services' });
  await expect(serviceComparison).toBeVisible();
  await expect(serviceComparison.locator('tbody tr').filter({ hasText: 'Assessed written fixed-price quote.' })).toHaveCount(4);
  await expect(page.getByText(/written hourly-rate quote/)).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/3-hour minimum|1-hour call-out|minimum total charge/i);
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
    if (request.url().includes('/api/clearance-enquiry') || request.url() === web3forms) outbound.push(request.method());
  });
  await page.goto('/get-clearance-quote/');
  await expect(page.locator('main')).not.toContainText(/3-hour minimum|1-hour call-out|minimum total charge/i);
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

const web3forms = 'https://api.web3forms.com/submit';

let fixtureMain: string | undefined;

async function markMockIntake(page: Page, provider = web3forms) {
  fixtureMain ??= execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { readFileSync } from 'node:fs';
    import { clearanceReleasePages, renderClearanceShell } from './site-src/data/clearance-pages.mjs';
    const source = readFileSync('site-src/content/clearance/quote.html', 'utf8');
    const quotePage = clearanceReleasePages(true).find(entry => entry.output === 'get-clearance-quote/index.html');
    process.stdout.write(renderClearanceShell(source, quotePage).split('</main>')[0] + '</main>');
  `], { cwd: path.resolve(__dirname, '..'), encoding: 'utf8' });
  const liveMain = fixtureMain.replaceAll(web3forms, provider);
  await page.route('**/get-clearance-quote/**', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/<main\b[\s\S]*?<\/main>/, liveMain);
    await route.fulfill({ response, body });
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

test('the enquiry form is laid out before its script runs, so nothing below it shifts', async ({ page }) => {
  // Only Chromium implements the layout-shift entry type. Elsewhere the geometry assertions below are the proof,
  // and a missing observer is never read as zero shift.
  await page.addInitScript(() => {
    const shifts: number[] = [];
    const state = window as unknown as { zqShifts: number[]; zqShiftObserved: boolean };
    state.zqShifts = shifts;
    state.zqShiftObserved = false;
    if (!PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) return;
    state.zqShiftObserved = true;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!entry.hadRecentInput) shifts.push(entry.value);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/clearance-quote.mjs*', async route => {
    await gate;
    await route.continue().catch(() => {});
  });
  try {
    await page.goto('/get-clearance-quote/', { waitUntil: 'commit' });
    const form = page.locator('[data-clearance-enquiry]');
    // The script is held back, so this proves the form does not depend on it.
    await expect(form).toBeVisible();
    const footer = page.locator('footer.footer-shell');
    const top = (locator: typeof footer) => locator.evaluate(element => Math.round(element.getBoundingClientRect().top + window.scrollY));
    const before = { form: await top(form), footer: await top(footer), height: await form.evaluate(element => element.getBoundingClientRect().height) };
    expect(before.height).toBeGreaterThan(300);
    release();
    await page.waitForLoadState('load');
    await page.waitForTimeout(500);
    expect({ form: await top(form), footer: await top(footer) }).toEqual({ form: before.form, footer: before.footer });
    const { total, observed } = await page.evaluate(() => {
      const state = window as unknown as { zqShifts: number[]; zqShiftObserved: boolean };
      return { total: state.zqShifts.reduce((sum, value) => sum + value, 0), observed: state.zqShiftObserved };
    });
    if (observed) expect(total).toBeLessThan(0.01);
  } finally {
    release();
    await page.unroute('**/clearance-quote.mjs*').catch(() => {});
  }
});

const mockProvider = 'http://127.0.0.1:' + (process.env.PLAYWRIGHT_PORT ?? '3117') + '/__mock-provider';

// Backstop: the fixture rewrites the form target to the local mock, so nothing should ever reach the real provider.
// If it does, the request is aborted here (never sent) and the test fails.
async function blockRealProvider(page: Page): Promise<string[]> {
  const escaped: string[] = [];
  await page.route(/^https:\/\/([^/]+\.)?web3forms\.com\//, route => {
    escaped.push(route.request().method() + ' ' + route.request().url());
    return route.abort();
  });
  return escaped;
}

test.describe('the visible enquiry form before its script runs', () => {
  // Native and scripted submissions go to a same-origin mock, never to the real provider.
  const submissions: { method: string; body: string }[] = [];
  let escaped: string[] = [];

  test.afterEach(() => {
    expect(escaped, 'no request may reach the real provider').toEqual([]);
  });

  test.beforeEach(async ({ page }) => {
    submissions.length = 0;
    escaped = await blockRealProvider(page);
    await markMockIntake(page, mockProvider);
    await page.route(mockProvider, async route => {
      const request = route.request();
      submissions.push({ method: request.method(), body: request.postData() ?? '' });
      await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>mock provider</title>' });
    });
  });

  async function fillNative(page: Page) {
    await page.getByRole('combobox', { name: 'Clearance type' }).selectOption('estate');
    await page.getByRole('combobox', { name: 'Approximate property size' }).selectOption('2-bedrooms');
    await page.getByRole('textbox', { name: 'Property suburb' }).fill('Adelaide');
    await page.getByRole('textbox', { name: 'Brief description' }).fill('Mocked provider test only.');
    await page.getByRole('textbox', { name: 'Full name' }).fill('Fixture Customer');
    await page.getByRole('textbox', { name: 'Phone number' }).fill('0400000000');
    await page.getByRole('textbox', { name: 'Email address' }).fill('fixture@example.test');
  }

  test('consent and native validation still apply before the script loads', async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/clearance-quote.mjs*', async route => { await gate; await route.continue().catch(() => {}); });
    try {
      await page.goto('/get-clearance-quote/', { waitUntil: 'commit' });
      await expect(page.locator('[data-clearance-enquiry]')).toBeVisible();
      await fillNative(page);
      const consent = page.getByRole('checkbox', { name: /I agree that ZQ/ });
      expect(await consent.evaluate((box: HTMLInputElement) => box.required)).toBe(true);
      await page.locator('[data-clearance-submit]').click();
      expect(await page.locator('[data-clearance-enquiry]').evaluate((form: HTMLFormElement) => form.checkValidity())).toBe(false);
      await page.waitForTimeout(300);
      expect(submissions).toHaveLength(0);
    } finally {
      release();
      await page.unroute('**/clearance-quote.mjs*').catch(() => {});
    }
  });

  test('a failed script load leaves one native submission path and no accepted-enquiry tracking', async ({ page }) => {
    await page.route('**/clearance-quote.mjs*', route => route.abort());
    await page.goto('/get-clearance-quote/');
    await expect(page.locator('[data-clearance-enquiry]')).toBeVisible();
    await fillNative(page);
    await page.getByRole('checkbox', { name: /I agree that ZQ/ }).check();
    await Promise.all([
      page.waitForRequest(mockProvider),
      page.locator('[data-clearance-submit]').click(),
    ]);
    // WebKit reports the request before the route handler has run, so wait for the handler.
    await expect.poll(() => submissions.length).toBe(1);
    expect(submissions[0].method).toBe('POST');
    // The approved fallback keeps the provider redirect. Accepted-enquiry tracking cannot fire: the clearance
    // script has no tracking code (guarded in tests/clearance-quote-layout.test.mjs).
    expect(submissions[0].body).toContain('redirect');
  });

  test('a delayed script does not duplicate a submission', async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/clearance-quote.mjs*', async route => { await gate; await route.continue().catch(() => {}); });
    try {
      await page.goto('/get-clearance-quote/', { waitUntil: 'commit' });
      await expect(page.locator('[data-clearance-enquiry]')).toBeVisible();
      release();
      await page.waitForLoadState('load');
      await fillNative(page);
      await page.getByRole('checkbox', { name: /I agree that ZQ/ }).check();
      await page.route(mockProvider, async route => {
        submissions.push({ method: route.request().method(), body: route.request().postData() ?? '' });
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
      });
      await page.locator('[data-clearance-enquiry]').evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
      await expect(page.locator('[data-clearance-confirmation]')).toBeVisible();
      expect(submissions.filter(entry => entry.body.includes('Fixture Customer'))).toHaveLength(1);
    } finally {
      release();
      await page.unroute('**/clearance-quote.mjs*').catch(() => {});
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the visible form posts once through the approved provider fallback', async ({ page }) => {
    const posts: string[] = [];
    const escaped = await blockRealProvider(page);
    await markMockIntake(page, mockProvider);
    await page.route(mockProvider, async route => {
      posts.push(route.request().method());
      await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>mock provider</title>' });
    });
    await page.goto('/get-clearance-quote/');
    await expect(page.locator('[data-clearance-enquiry]')).toBeVisible();
    await page.getByRole('combobox', { name: 'Clearance type' }).selectOption('estate');
    await page.getByRole('combobox', { name: 'Approximate property size' }).selectOption('2-bedrooms');
    await page.getByRole('textbox', { name: 'Property suburb' }).fill('Adelaide');
    await page.getByRole('textbox', { name: 'Brief description' }).fill('Mocked provider test only.');
    await page.getByRole('textbox', { name: 'Full name' }).fill('Fixture Customer');
    await page.getByRole('textbox', { name: 'Phone number' }).fill('0400000000');
    await page.getByRole('textbox', { name: 'Email address' }).fill('fixture@example.test');
    await page.getByRole('checkbox', { name: /I agree that ZQ/ }).check();
    await Promise.all([page.waitForRequest(mockProvider), page.locator('[data-clearance-submit]').click()]);
    await expect.poll(() => posts.length).toBe(1);
    expect(posts).toEqual(['POST']);
    expect(escaped, 'no request may reach the real provider').toEqual([]);
  });
});

test('clearance links select the requested service and invalid parameters fall back to a blank choice', async ({ page }) => {
  for (const [slug, service] of [
    ['property-clearance-adelaide', ''],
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
    const href = service ? '/get-clearance-quote/?service=' + service : '/get-clearance-quote/';
    await expect(page.locator('main .clearance-hero').getByRole('link', { name: 'View the enquiry walkthrough' })).toHaveAttribute('href', href);
    await page.goto(href);
    await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue(service);
  }
  for (const query of ['', '?service=unknown', '?service=estate&service=rubbish']) {
    await page.goto('/get-clearance-quote/' + query);
    await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue('');
  }
});

test('provider rejection preserves the brief and only confirmed success displays receipt', async ({ page }) => {
  let attempts = 0;
  await page.route(web3forms, route => {
    const request = route.request();
    const body = request.postDataJSON();
    expect(request.method()).toBe('POST');
    expect(request.headers()['content-type']).toBe('application/json');
    expect(body.service).toBe('rubbish');
    expect(body.subject).toBe('Clearance assessment request - ZQ Removals');
    expect(typeof body.access_key).toBe('string');
    expect(body.redirect).toBeUndefined();
    expect(body.email).toBe('fixture@example.test');
    attempts++;
    if (attempts === 1) return route.fulfill({ json: { success: false } });
    if (attempts === 2) return route.fulfill({ status: 503, json: { success: true } });
    if (attempts === 3) return route.fulfill({ contentType: 'application/json', body: '{' });
    if (attempts === 4) return route.abort();
    return route.fulfill({ json: { success: true } });
  });
  await openMockIntake(page, 'rubbish');
  const submit = page.locator('[data-clearance-submit]');
  const status = page.locator('[data-clearance-status]');
  const receipt = page.getByRole('heading', { name: 'Clearance enquiry received' });
  for (let attempt = 0; attempt < 4; attempt++) {
    await submit.click();
    await expect(status).toContainText(/could not confirm/i);
    await expect(status).toBeFocused();
    await expect(receipt).toBeHidden();
    await expect(page.getByRole('combobox', { name: 'Clearance type' })).toHaveValue('rubbish');
    await expect(page.getByRole('textbox', { name: 'Brief description' })).not.toHaveValue('');
  }
  await submit.click();
  await expect(receipt).toBeVisible();
  expect(attempts).toBe(5);
});

test('native validation prevents an incomplete clearance submission', async ({ page }) => {
  const requests: string[] = [];
  await page.route(web3forms, route => {
    requests.push(route.request().method());
    return route.abort();
  });
  await markMockIntake(page);
  await page.goto('/get-clearance-quote/');
  await page.locator('[data-clearance-submit]').click();
  await expect(page.getByRole('combobox', { name: 'Clearance type' })).toBeFocused();
  expect(requests).toEqual([]);
});

test('a clearance hub keeps a quote action on the first screen', async ({ page }) => {
  await page.goto('/property-clearance-adelaide/');
  const hero = page.locator('main section .zqh-actions').first();
  const barQuote = page.locator('#sticky-cta a[href="/get-clearance-quote/"]');
  await expect(async () => {
    const heroOnScreen = await hero.evaluate(node => node.getBoundingClientRect().top < window.innerHeight);
    const isWide = (page.viewportSize()?.width ?? 0) > 1023;
    expect(heroOnScreen || isWide || await barQuote.isVisible()).toBe(true);
  }).toPass();
});

test('home makes house clearance visible early and keeps the moving quote separate', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Professional Removalists & House Clearance in Adelaide');
  const hero = page.locator('.zqh-dual-hero');
  // Preserve the clearance homepage LCP image priority introduced in PR #216 while keeping legacy hero preloads absent.
  const fontPreload = page.locator('head link[rel="preload"][as="font"][href="/fonts/inter-latin.woff2"]');
  await expect(fontPreload).toHaveCount(1);
  await expect(fontPreload).not.toHaveAttribute('media');
  await expect(page.locator('head link[rel="preload"][as="image"][href^="/media/premium-template-hero"]')).toHaveCount(0);
  const preload = page.locator('head link[rel="preload"][as="image"][href="/media/home-hero-truck-860w.webp"][fetchpriority="high"]');
  await expect(preload).toHaveCount(1);
  await expect(preload).toHaveAttribute('imagesrcset', '/media/home-hero-truck-480w.webp 480w, /media/home-hero-truck-860w.webp 860w');
  const heroImage = hero.locator('img[src="/media/home-hero-truck-860w.webp"]');
  await expect(heroImage).toHaveAttribute('srcset', '/media/home-hero-truck-480w.webp 480w, /media/home-hero-truck-860w.webp 860w');
  await expect(heroImage).toHaveAttribute('sizes', /^\(max-width: 740px\) 92vw,/);
  await expect(heroImage).toHaveAttribute('width', '860');
  await expect(heroImage).toHaveAttribute('height', '574');
  await expect(heroImage).toHaveAttribute('loading', 'eager');
  await expect(heroImage).toHaveAttribute('fetchpriority', 'high');
  await expect(hero.getByText('Clearance preview — online enquiries are not sent.')).toBeVisible();
  await expect(hero.getByRole('link', { name: 'Preview the clearance enquiry' })).toHaveAttribute('href', '/get-clearance-quote/');
  await expect(hero.getByRole('link', { name: 'Get a Moving Quote' })).toHaveAttribute('href', '/contact-us/#quote-form');
  // Core removal services come first; the clearance detail follows them.
  await expect(page.locator('#services + #property-clearance')).toHaveCount(1);
  if ((page.viewportSize()?.width ?? 0) <= 1100) {
    // One phone action and the brand name; clearance links live in the menu.
    const header = page.locator('.site-header');
    await expect(header.locator('a.header-call-compact')).toHaveAttribute('href', 'tel:+61433819989');
    await expect(header.locator('.brand-copy strong')).toBeVisible();
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(76);
  }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  const section = page.locator('#property-clearance');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(/Need a property cleared\?/);
  await expect(section.getByText(/hourly-rate quotation/)).toHaveCount(0);
  await expect(section.locator('a[data-lead-event]')).toHaveCount(0);
  // The category cards fold on phones; open them as a visitor would.
  const fold = section.locator('[data-phone-fold] > summary');
  if (await fold.isVisible()) await fold.click();
  await expect(section.getByRole('heading', { level: 3 })).toHaveCount(6);
  await expect(section.getByRole('link', { name: 'Preview the clearance enquiry' })).toHaveAttribute('href', '/get-clearance-quote/');
  const nav = await openClearanceNavigation(page);
  await expect(nav.getByRole('link')).toHaveCount(17);
  await expect(nav.locator('a[href="/property-clearance-adelaide/"]')).toHaveCount(2);
  await expect(nav.getByRole('link', { name: 'All clearance services', exact: true })).toHaveAttribute('href', '/property-clearance-adelaide/');
  await expect(nav.getByRole('link', { name: 'House Clearance Hub', exact: true })).toHaveAttribute('href', '/property-clearance-adelaide/');
  await expect(nav.getByRole('link', { name: 'Clearance Guides', exact: true })).toHaveAttribute('href', '/clearance-guides/');
  await expect(nav.locator('a[href="/house-clearance-adelaide/"]')).toHaveCount(0);
  for (const slug of ['rubbish-removal-adelaide', 'rental-property-clearance-adelaide', 'commercial-clearance-adelaide', 'pre-sale-property-clearance-adelaide']) {
    await expect(nav.locator(`a[href="/${slug}/"]`)).toBeVisible();
  }
  await expect(nav.getByRole('link', { name: 'Partial Property Clearances' })).toHaveAttribute('href', '/property-clearance-adelaide/#partial-clearance');
  expect((await clearanceAccessibility(page)).filter(({ rule }) => rule === 'color-contrast')).toEqual([]);
  // Measure both the header on this viewport and the clearance section.
  expect(await page.evaluate(overflow)).toBe(false);
  if (process.env.ZQ_CLEARANCE_SCREENSHOTS && ['chromium-375', 'chromium-desktop'].includes(info.project.name)) {
    await nav.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-navigation.png`) });
    await section.screenshot({ path: path.join(process.env.ZQ_CLEARANCE_SCREENSHOTS, `${info.project.name}-home-section.png`) });
  }
});

test('all clearance routes remain usable, canonical and noindex at representative sizes', async ({ page, baseURL }, info) => {
  test.skip(!['chromium-375', 'chromium-desktop'].includes(info.project.name), 'Representative mobile and desktop sizes');
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (new URL(response.url()).origin === baseURL && response.status() >= 400) {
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
      if (['deceased-estate-clearance-adelaide', 'downsizing-services-adelaide', 'rental-property-clearance-adelaide'].includes(slug)) {
        const action = page.locator('main[data-calm] .clearance-hero .zq-v2-button').first();
        await expect(action).toHaveCSS('background-color', 'rgb(246, 248, 241)');
        await expect(action).toHaveCSS('animation-name', 'none');
      }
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
          await expect(page.locator("#sticky-cta a", { hasText: "Referral walkthrough" }))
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

test('clearance blocks a concurrent submit and recovers after a timeout', async ({ page }) => {
  await page.addInitScript(() => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = () => timeout(1500);
  });
  let attempts = 0;
  await page.route(web3forms, async route => {
    attempts++;
    await new Promise(resolve => setTimeout(resolve, 1900));
    await route.abort().catch(() => {});
  });
  await openMockIntake(page);
  const form = page.locator('[data-clearance-enquiry]');
  await form.evaluate((element: HTMLFormElement) => {
    element.requestSubmit();
    element.requestSubmit();
  });
  const submit = page.locator('[data-clearance-submit]');
  await expect(submit).toBeDisabled();
  await expect(page.locator('[data-clearance-status]')).toContainText(/could not confirm/i);
  await expect(submit).toBeEnabled();
  await expect(form.locator('[name=email]')).toHaveValue('fixture@example.test');
  expect(attempts).toBe(1);
});