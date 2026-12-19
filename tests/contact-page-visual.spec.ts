import { test, expect } from '@playwright/test';
import { externalRequests } from './helpers/server';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(externalRequests(baseURL), route => route.abort());
});

test('contact page matches the homepage design system and remains readable', async ({ page }, testInfo) => {
  await page.goto('/contact-us/');
  await page.evaluate(async () => { await document.fonts.ready; });

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.contact-hero-shell a.zq-v2-button-primary')).toContainText('Get my moving quote');
  await expect(page.locator('.contact-hero-shell .zq-v2-button-outline')).toContainText('Call 0433 819 989');
  await expect(page.locator('.quote-form-premium label:not(.quote-package-option) > span')).toHaveCount(13);

  const packageLabels = page.locator('.quote-package-option .quote-package-identity');
  await expect(packageLabels.first()).toBeVisible();
  expect(await packageLabels.evaluateAll(labels => labels.every(label =>
    label.scrollWidth <= label.clientWidth + 1
  ))).toBe(true);

  await expect(page.locator('.contact-hero-grid > .quote-form-shell + .contact-support')).toHaveCount(1);

  const smallPackage = page.locator('input[name="crew_package"][value="Small truck, crew confirmed with quote — $71.50 / 30 min inc GST ($65 ex GST)"]');
  const smallCard = smallPackage.locator('xpath=ancestor::label');
  await expect(smallCard.locator('.quote-package-identity')).toContainText('Crew confirmed with your quote');
  await expect(smallCard.locator('.quote-package-rate')).toHaveText(/\$71\.50\s*\/ 30 min inc GST\s*\$65 ex GST/);
  await expect(smallPackage).not.toBeChecked();
  const twoPersonPackage = page.locator('input[name="crew_package"][value="2 Men + Truck — $82.50 / 30 min inc GST ($75 ex GST)"]');
  const threePersonPackage = page.locator('input[name="crew_package"][value="3 Men + Truck — $97.90 / 30 min inc GST ($89 ex GST)"]');
  const twoPersonCard = twoPersonPackage.locator('xpath=ancestor::label');
  await expect(twoPersonCard.locator('.quote-package-identity')).toContainText('2 movers');
  await expect(twoPersonCard.locator('.quote-package-rate')).toHaveText(/\$82\.50\s*\/ 30 min inc GST\s*\$75 ex GST/);
  const threePersonCard = threePersonPackage.locator('xpath=ancestor::label');
  await expect(threePersonCard.locator('.quote-package-identity')).toContainText('3 movers');
  await expect(threePersonCard.locator('.quote-package-rate')).toHaveText(/\$97\.90\s*\/ 30 min inc GST\s*\$89 ex GST/);
  await expect(twoPersonPackage).not.toBeChecked();
  await expect(threePersonPackage).not.toBeChecked();
  await threePersonPackage.check();
  await expect(threePersonPackage).toBeChecked();

  const visualContract = await page.evaluate(() => {
    const style = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      const computed = getComputedStyle(element);
      let surface: HTMLElement | null = element;
      let background = computed.backgroundColor;
      while (surface && (background === 'rgba(0, 0, 0, 0)' || background === 'transparent')) {
        surface = surface.parentElement;
        if (surface) background = getComputedStyle(surface).backgroundColor;
      }
      return {
        background,
        color: computed.color,
        borderColor: computed.borderColor,
        fontSize: Number.parseFloat(computed.fontSize),
      };
    };

    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      header: style('.site-header'),
      heroHeading: style('.contact-hero-shell h1'),
      primaryCta: style('.contact-hero-shell a.zq-v2-button-primary'),
      secondaryCta: style('.contact-hero-shell .zq-v2-button-outline'),
      label: style('.quote-form-premium label span'),
      field: style('.quote-form-premium input[name="name"]'),
    };
  });

  expect(visualContract.documentWidth).toBeLessThanOrEqual(visualContract.viewportWidth);
  const luminance = (color: string) => {
    const components = color.match(/[\d.]+/g)?.map(Number);
    if (!components || components.length < 3) throw new Error(`Unsupported computed color: ${color}`);
    if (components.length > 3 && components[3] !== 1) throw new Error(`Contrast requires an opaque surface: ${color}`);
    const [red, green, blue] = components.slice(0, 3).map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return red * 0.2126 + green * 0.7152 + blue * 0.0722;
  };
  for (const [name, style] of Object.entries({ primaryCta: visualContract.primaryCta, label: visualContract.label, field: visualContract.field })) {
    const foreground = luminance(style.color);
    const background = luminance(style.background);
    expect((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05), `${name} text contrast`).toBeGreaterThanOrEqual(4.5);
  }
  expect(visualContract.heroHeading.fontSize).toBeGreaterThanOrEqual(32);
  expect(visualContract.field.fontSize).toBeGreaterThanOrEqual(16);
  await expect(page.locator('.contact-hero-shell h1')).toBeVisible();
  await expect(page.locator('.contact-hero-shell .zq-v2-button-outline')).toBeVisible();

  const moveScope = page.locator('form[data-quote-form="quote"] select[name="move_scope"]');
  await moveScope.focus();
  await expect(moveScope).toBeFocused();
  await page.screenshot({
    path: testInfo.outputPath('contact-us.png'),
    fullPage: true,
  });
});
