import { mkdirSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { externalRequests } from './helpers/server';

// No real enquiry is ever sent: every external request, including Web3Forms, is aborted.
const VIEWPORTS = [320, 360, 390, 412, 768, 1024, 1440, 1920];
const PAGES = ['/', '/removalists-adelaide-prices/', '/same-day-removalists-adelaide/', '/office-removals-adelaide/', '/contact-us/'];
const SHOTS = process.env.PHASE14_SHOTS; // optional directory for screenshots
const MIN_TARGET = 24; // WCAG 2.2 AA 2.5.8 minimum; the design aims higher on mobile

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), route => route.abort());
});

const height = (width: number) => (width < 768 ? 800 : width < 1440 ? 900 : 1000);

async function settle(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: height(width) });
  await page.goto(path);
  // Dismiss consent so the banner cannot hide what is being measured.
  const reject = page.locator('[data-consent-reject]').first();
  if (await reject.isVisible().catch(() => false)) await reject.click();
}

test('no horizontal overflow at any viewport on key pages', async ({ page }) => {
  const failures: string[] = [];
  for (const path of PAGES) {
    for (const width of VIEWPORTS) {
      await settle(page, path, width);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) failures.push(`${path} @${width}: ${overflow}px`);
      if (SHOTS && ['/', '/contact-us/'].includes(path)) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: `${SHOTS}/${path === '/' ? 'home' : 'contact'}-${width}.png` });
      }
    }
  }
  expect(failures).toEqual([]);
});

test('phone links are valid tel: links with the business number and meet the touch target minimum', async ({ page }) => {
  const failures: string[] = [];
  for (const width of VIEWPORTS) {
    await settle(page, '/', width);
    const links = await page.$$eval('a[href^="tel:"]', nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return { href: node.getAttribute('href'), w: rect.width, h: rect.height, visible: style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 };
    }));
    const visible = links.filter(link => link.visible);
    if (!visible.length) failures.push(`@${width}: no visible tel link`);
    for (const link of links) {
      if (link.href !== 'tel:+61433819989') failures.push(`@${width}: unexpected tel href ${link.href}`);
    }
    for (const link of visible) if (link.h < MIN_TARGET && link.w < MIN_TARGET) failures.push(`@${width}: tel target ${Math.round(link.w)}x${Math.round(link.h)}`);
  }
  expect(failures).toEqual([]);
});

test('the quote form blocks an empty submit with native validation, at every viewport', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', request => { if (/web3forms|\/api\/quote/.test(request.url())) sent.push(request.url()); });
  const failures: string[] = [];
  for (const width of VIEWPORTS) {
    await settle(page, '/contact-us/', width);
    const form = page.locator('form').filter({ has: page.locator('[name="phone"]') }).first();
    await expect(form).toBeVisible();
    await form.locator('[type="submit"]').first().click();
    const invalid = await form.evaluate(node => (node as HTMLFormElement).querySelectorAll(':invalid').length);
    if (invalid < 1) failures.push(`@${width}: empty submit was not blocked`);
  }
  expect(failures).toEqual([]);
  expect(sent).toEqual([]);
});

test('form fields have accessible names and visible focus', async ({ page }) => {
  const failures: string[] = [];
  for (const width of [320, 390, 1440]) {
    await settle(page, '/contact-us/', width);
    const unnamed = await page.$$eval('form input:not([type=hidden]):not([hidden]), form select, form textarea', nodes => nodes
      .filter(node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
      .filter(node => {
        const el = node as HTMLInputElement;
        const labelled = (el.labels && el.labels.length) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
        return !labelled;
      })
      .map(node => (node as HTMLInputElement).name || node.tagName));
    if (unnamed.length) failures.push(`@${width}: unlabelled ${unnamed.join(',')}`);
    const field = page.locator('form [name="phone"]').first();
    await field.focus();
    const outline = await field.evaluate(node => { const s = getComputedStyle(node); return { width: parseFloat(s.outlineWidth), style: s.outlineStyle, shadow: s.boxShadow }; });
    if (!(outline.style !== 'none' && outline.width > 0) && outline.shadow === 'none') failures.push(`@${width}: no visible focus indicator on phone field`);
  }
  expect(failures).toEqual([]);
});

test('mobile menu opens, exposes links and closes with Escape', async ({ page }) => {
  for (const width of [320, 390, 412]) {
    await settle(page, '/', width);
    const toggle = page.locator('summary.mobile-menu-trigger');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const controlled = await toggle.getAttribute('aria-controls');
    await expect(page.locator(`#${controlled} a`).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  }
});

test('reduced motion removes non-essential animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settle(page, '/', 390);
  const animated = await page.evaluate(() => document.getAnimations().filter(a => (a.effect?.getTiming().iterations ?? 1) === Infinity).length);
  expect(animated).toBe(0);
});
