import { test, expect } from '@playwright/test';
import { externalRequests } from './helpers/server';

test.beforeEach(async ({ page, baseURL }) => {
  // Only local assets and explicitly mocked endpoints may receive requests.
  await page.route(externalRequests(baseURL), route => route.abort());
});

test('submit artwork survives initial pageshow, rejected submission and history restoration', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', route => route.fulfill({ json: { success: false, message: 'Fixture rejected' } }));
  await page.goto('/');
  await expect(page.locator('form[data-quote-form="quote"]')).toHaveCount(1);
  const form = page.locator('#quote-form');
  const button = form.locator('button[type="submit"]');
  await expect(button.locator('svg use')).toHaveAttribute('href', '#zq-i-arrow');
  const markup = await button.innerHTML();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements)) {
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) || !field.required) continue;
      if (field instanceof HTMLSelectElement) field.value = Array.from(field.options).find(option => option.value)?.value || '';
      else if (field instanceof HTMLInputElement && ['radio', 'checkbox'].includes(field.type)) field.checked = true;
      else field.value = field.type === 'email' ? 'qa@example.com' : field.type === 'tel' ? '0400000000' : field.type === 'date' ? '2099-01-01' : 'QA fixture';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(await button.innerHTML()).toBe(markup);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  expect(await button.innerHTML()).toBe(markup);
  await expect(button).toBeEnabled();
});

test('calculator updates and preserves attached inventory in the actual quote endpoint payload', async ({ page }) => {
  let payload: Record<string, unknown> | undefined;
  await page.route('https://api.web3forms.com/submit', async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
  });
  await page.goto('/');
  await page.locator('.calc-preset-pill').filter({ hasText: /reset all/i }).click();
  await expect(page.locator('#calcTotalM3')).toHaveText('0.0');
  await page.locator('.calculator-builder summary').click();
  const increase = page.locator('.calc-step-btn[aria-label^="Increase"]').first();
  await increase.click();
  const volume = Number(await page.locator('#calcTotalM3').textContent());
  expect(volume).toBeGreaterThan(0);
  await increase.click();
  await expect(page.locator('#calcTotalM3')).toHaveText((volume * 2).toFixed(1));
  const beforePacking = await page.locator('#calcTotalCostRange').textContent();
  // Self-packing is not a quoted service, so the attached enquiry text must not say it is.
  await page.locator('.calc-attach-btn').click();
  await expect(page.locator('#quote-form [name="message"]')).toHaveValue(/Packing: Self-Packed \(Ready to Load\)\]/);
  await page.locator('#calcPacking').selectOption('full');
  // Packing is quoted separately, so choosing it must not move the total.
  await expect(page.locator('#calcTotalCostRange')).toHaveText(beforePacking!);
  // GST is added once: the displayed total is the ex-GST subtotal plus GST.
  const amounts = async (id: string) => ((await page.locator(id).textContent())!.match(/\$[\d,.]+/g) ?? []).map(value => Math.round(Number(value.slice(1).replace(/,/g, '')) * 100));
  const [ex, gst, inc] = [await amounts('#calcSubtotalExGst'), await amounts('#calcGstAmount'), await amounts('#calcTotalCostRange')];
  expect(ex).toEqual([60000]);
  expect(gst).toEqual(ex.map(cents => Math.round(cents / 10)));
  expect(inc).toEqual(ex.map((cents, index) => cents + gst[index]));
  // A small load may take less than three hours, but the quote includes three
  // billable moving hours plus one call-out at the selected hourly rate.
  await expect(page.locator('#calcEstHours')).toHaveText('2 – 3 hours');
  await expect(page.locator('#calcBillableHours')).toHaveText('3 hours');
  const [hourlyEx] = (await amounts('#calcHourlyRate')).slice(-1);
  expect(ex).toEqual([4 * hourlyEx]);
  expect((await amounts('#calcCallOut')).at(-1)).toBe(hourlyEx);
  await page.locator('.calc-attach-btn').click();
  const form = page.locator('#quote-form');
  const inventory = await form.locator('[name="attached_inventory"]').inputValue();
  await expect(form.locator('[name="message"]')).toHaveValue(/Selected items:/);
  await expect(page.locator('#attachedInventoryBanner')).toBeVisible();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements)) {
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement) || !field.required) continue;
      if (field instanceof HTMLSelectElement) field.value = Array.from(field.options).find(option => option.value)?.value || '';
      else if (field.type === 'radio' || field.type === 'checkbox') field.checked = true;
      else field.value = field.type === 'email' ? 'qa@example.com' : field.type === 'tel' ? '0400000000' : field.type === 'date' ? '2099-01-01' : 'QA fixture';
    }
    element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(payload?.attached_inventory).toBe(inventory);
  expect(payload?.message).toContain('Selected items:');
  expect(payload?.message).toContain('2 – 3 hours moving, 3 hours billable moving time · Hourly rate $165 per hour inc GST ($150 ex GST) · Call-out 1 hour · $165 inc GST ($150 ex GST) · Ex GST $600 · GST $60 · Total $660 inc GST');
  expect(String(payload?.message).match(/Packing: [^\]]*quoted separately/)).not.toBeNull();
  expect(String(payload?.message)).not.toMatch(/quoted separately\), quoted separately/);
  await expect(form.locator('[name="attached_inventory"]')).toHaveValue(inventory);
  await form.locator('[name="crew_package"]').selectOption({ label: 'Large truck — 3 movers — $97.90 / 30 min inc GST ($89 ex GST)' });
  await expect(form.locator('[name="message"]')).not.toHaveValue(/Local estimate/);
  await form.locator('[name="crew_package"]').selectOption({ label: 'Large truck — 2 movers — $82.50 / 30 min inc GST ($75 ex GST)' });
  await page.locator('.calc-attach-btn').click();
  await expect(form.locator('[name="message"]')).toHaveValue(/Total \$660/);
  await form.locator('[name="move_scope"]').selectOption('Packing or other support');
  await expect(form.locator('[name="message"]')).not.toHaveValue(/Local estimate/);
  await expect(form.locator('[name="published_rate"]')).toHaveValue('Written quote required');
  await form.locator('[name="move_scope"]').selectOption('House move');
  await page.locator('.calc-attach-btn').click();
  await form.locator('[name="move_scope"]').selectOption('Interstate move');
  await expect(form.locator('[name="message"]')).toHaveValue(/Attached Inventory:/);
  await expect(form.locator('[name="message"]')).not.toHaveValue(/Local estimate|Total \$660/);
});

test('service-area filters and route selection produce usable quote inputs', async ({ page }) => {
  await page.goto('/');
  await page.locator('.suburb-tab[data-region="east"]').click();
  await expect(page.locator('.suburb-tab[data-region="east"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.suburb-tab[data-region="all"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#suburbsGrid .zq-suburb-card')).toHaveCount(2);
  const norwood = page.locator('#suburbsGrid .zq-suburb-card').filter({ hasText: 'Norwood' });
  await expect(norwood.locator('a')).toHaveAttribute('href', '/removalists-norwood/');
  await norwood.getByRole('button', { name: 'Select for Quote' }).click();
  await expect(page.locator('#quote-form [name="pickup_suburb"]')).toHaveValue('Norwood');
  await page.locator('#route-tab-syd').click();
  await expect(page.locator('#route-tab-syd')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#route-tab-mel')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#routeDetailPanel')).toContainText('Sydney');
});

test('quick estimator changes rates and transfers the chosen move into the quote', async ({ page }) => {
  await page.goto('/');
  await page.locator('.hero-size-btn[data-size="2"]').click();
  await expect(page.locator('#heroEstPrice')).toContainText('$97.90 / 30 min inc GST');
  await page.locator('#scope-interstate').click();
  await expect(page.locator('#scope-interstate')).toHaveAttribute('aria-selected', 'true');
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Melbourne');
  await page.locator('.hero-transfer-btn').click();
  await expect(page.locator('#quote-form [name="pickup_suburb"]')).toHaveValue('Norwood');
  await expect(page.locator('#quote-form [name="dropoff_suburb"]')).toHaveValue('Melbourne');
  await expect(page.locator('#quote-form [name="move_scope"]')).toHaveValue('Interstate move');
  await expect(page.locator('#quote-form [name="move_size"]')).toHaveValue('Four or more bedrooms');
});

for (const width of [320, 375, 390, 768, 1366, 1920]) {
  test(`truck packages preserve choices and enquiry rates at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let payload: Record<string, unknown> | undefined;
    await page.route('https://api.web3forms.com/submit', async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Reject optional' }).click();
    await expect(page.locator('#hero-estimator')).not.toContainText(/Typical total|m³|\d+T Truck/);
    const small = page.getByRole('radio', { name: /Small truck/i });
    const large = page.getByRole('radio', { name: /Large truck/i });
    for (const [size, rate, minimum] of [[0, '$71.50', '$572'], [1, '$82.50', '$660'], [2, '$97.90', '$783.20'], [3, '$71.50', '$572']] as const) {
      await page.locator(`.hero-size-btn[data-size="${size}"]`).click();
      await expect(page.locator('#heroEstPrice')).toContainText(rate);
      await expect(page.locator('#heroEstMinimum')).toHaveText(`Minimum total charge: ${minimum} inc GST`);
    }
    await small.click();
    await expect(page.locator('#heroEstPrice')).toHaveText('$71.50 / 30 min inc GST ($65 ex GST)');
    await page.locator('.hero-size-btn[data-size="2"]').click();
    await expect(small).toBeChecked();
    await small.focus();
    await page.keyboard.press('ArrowRight');
    await expect(large).toBeChecked();
    await expect(page.locator('#heroEstPrice')).toHaveText('$82.50 / 30 min inc GST ($75 ex GST)');
    await page.locator('#heroCrew').selectOption('large3');
    await expect(page.locator('#heroEstPrice')).toHaveText('$97.90 / 30 min inc GST ($89 ex GST)');
    await page.locator('#scope-office').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('Written quote required');
    await expect(page.locator('#heroEstMinimum')).toBeHidden();
    await page.locator('#scope-interstate').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('Route-specific quote required');
    await expect(page.locator('#heroEstMinimum')).toBeHidden();
    await page.locator('#scope-local').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('$97.90 / 30 min inc GST ($89 ex GST)');
    await page.locator('.hero-transfer-btn').click();
    const form = page.locator('#quote-form');
    await expect(form.locator('[name="crew_package"]')).toHaveValue(/Large truck.*3 movers/);
    await form.locator('[name="crew_package"]').selectOption({ label: 'Small truck — $71.50 / 30 min inc GST ($65 ex GST); crew confirmed with quote' });
    await expect(small).toBeChecked();
    await expect(form.locator('[name="published_rate"]')).toHaveValue('$71.50 / 30 min inc GST ($65 ex GST)');
    await form.locator('[name="name"]').fill('QA fixture');
    await form.locator('[name="email"]').fill('qa@example.com');
    await form.locator('[name="phone"]').fill('0400000000');
    await form.locator('[name="pickup_suburb"]').fill('Norwood');
    await form.locator('[name="dropoff_suburb"]').fill('Glenelg');
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
    expect(payload?.crew_package).toContain('Small truck');
    expect(payload?.published_rate).toBe('$71.50 / 30 min inc GST ($65 ex GST)');
    expect(payload?.crew_request).toBe('Confirmed with quote');
    for (const [key, rate] of [['large2', '$82.50 / 30 min inc GST ($75 ex GST)'], ['large3', '$97.90 / 30 min inc GST ($89 ex GST)']]) {
      const label = await form.locator(`option[data-package="${key}"]`).innerText();
      await form.locator('[name="crew_package"]').selectOption({ label });
      await form.locator('button[type="submit"]').click();
      await expect.poll(() => payload?.published_rate).toBe(rate);
      expect(payload?.crew_request).toBe(key === 'large2' ? '2 movers' : '3 movers');
    }
    await form.locator('[name="move_scope"]').selectOption('Interstate move');
    await form.locator('button[type="submit"]').click();
    await expect.poll(() => payload?.published_rate).toBe('Route-specific quote required');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const section = page.locator('#truck-selection');
    const photo = section.locator('.truck-photo').first();
    const art = await photo.boundingBox();
    expect(art!.width).toBeGreaterThan(240);
    expect(art!.height).toBeGreaterThan(200);
    // With srcset, naturalWidth is density-corrected, so check the file the browser chose: it must be an
    // approved variant and wide enough for the size it is drawn at (capped by the 1760px master).
    await expect.poll(() => section.locator('img').first().evaluate((img: HTMLImageElement) => {
      const chosen = Number(img.currentSrc.match(/\/truck-selection\/approved-artwork-(768|1440|1760)w\.webp$/)?.[1] ?? 0);
      return img.complete && img.naturalWidth > 0 && chosen >= Math.min(1760, Math.floor(img.getBoundingClientRect().width));
    })).toBe(true);
    await expect(section.locator('.hero-truck-surface').first()).toHaveCSS('transition-duration', '0s');
    await section.screenshot({ path: testInfo.outputPath(`truck-selection-${width}.png`) });
    if (width >= 768) {
      const cards = await section.locator('.hero-truck-surface').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      expect(cards[0].y).toBe(cards[1].y);
      expect(cards[0].height).toBe(cards[1].height);
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await section.locator('.truck-card-large').hover();
    await expect(section.locator('.truck-photo img').last()).toHaveCSS('transition-duration', '0.65s');
  });
}

test('truck cards reveal with a stagger and remain visible without scripting', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const cards = page.locator('#truck-selection .hero-truck-card');
  await cards.evaluateAll(nodes => nodes.forEach(node => node.addEventListener('animationstart', () => {
    node.setAttribute('data-observed-delay', getComputedStyle(node).animationDelay);
  })));
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.first()).toHaveAttribute('data-observed-delay', '0s');
  await expect(cards.last()).toHaveAttribute('data-observed-delay', '0.14s');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  const fallback = await context.newPage();
  await fallback.goto(baseURL + '/');
  await expect(fallback.locator('#truck-selection .hero-truck-card')).toHaveCount(2);
  await fallback.locator('#truck-selection').scrollIntoViewIfNeeded();
  await expect(fallback.getByRole('radio', { name: 'Small Truck', exact: true })).toBeVisible();
  expect(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

// Long price strings must wrap inside the calculator card; the card clips overflow, so a page-width check misses it.
for (const width of [320, 360, 390, 768, 1366]) {
  test(`calculator price rows stay readable inside their card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Reject optional' }).click();
    await page.locator('.calc-preset-pill').filter({ hasText: /4 bed/i }).click();
    await page.locator('.calc-price-details summary').click();
    const clipped = await page.locator('#calculator .calc-breakdown-item').evaluateAll(rows => rows.flatMap(row => {
      const card = row.parentElement!.getBoundingClientRect();
      return Array.from(row.children).filter(cell => {
        const box = cell.getBoundingClientRect();
        return box.width > 0 && (box.right > card.right + 0.5 || box.left < card.left - 0.5 || cell.scrollWidth > cell.clientWidth + 1 && cell.clientWidth > 0);
      }).map(cell => cell.textContent!.trim());
    }));
    expect(clipped).toEqual([]);
  });
}

test('the crew dropdown text is readable against its background', async ({ page }) => {
  await page.goto('/');
  const ratio = await page.locator('#heroCrew').evaluate((select: HTMLSelectElement) => {
    const parse = (value: string) => value.match(/[\d.]+/g)!.map(Number);
    let node: HTMLElement | null = select;
    let background = [255, 255, 255, 0];
    while (node) {
      const colour = parse(getComputedStyle(node).backgroundColor);
      if (colour.length < 4 || colour[3] === 1) { background = colour; break; }
      node = node.parentElement;
    }
    const luminance = (rgb: number[]) => rgb.slice(0, 3).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      .reduce((total, v, i) => total + v * [0.2126, 0.7152, 0.0722][i], 0);
    // An image layer over the colour would invalidate the measurement.
    if (/gradient\([^)]*(?:255,\s*255,\s*255|#fff)/i.test(getComputedStyle(select).backgroundImage)) return 0;
    const [a, b] = [luminance(parse(getComputedStyle(select).color)), luminance(background)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
  // WebKit reports the CSS colours but paints a light native control unless the native appearance is removed.
  await expect(page.locator('#heroCrew')).toHaveCSS('appearance', 'none');
});

test('office estimator excludes small-truck rates and local scope restores eligibility', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const small = page.getByRole('radio', { name: /Small truck/i });
  await small.click();
  await page.locator('#scope-office').click();
  await expect(page.locator('#heroEstPrice')).not.toContainText('$71.50');
  await expect(small).toBeDisabled();
  await page.locator('.hero-size-btn[data-size="0"]').click();
  await expect(page.locator('#heroEstPrice')).not.toContainText('$71.50');
  await page.locator('#scope-local').click();
  await expect(small).toBeEnabled();
});

test('eligible local small-truck rate transfers to the quote', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.locator('#scope-office').click();
  await page.locator('#scope-local').click();
  await page.getByRole('radio', { name: /Small truck/i }).click();
  await page.locator('.hero-transfer-btn').click();
  await expect(page.locator('#quote-form [name="published_rate"]')).toHaveValue(/\$71\.50/);
});

for (const scope of ['Interstate move', 'Office move']) {
  test(`${scope} enquiry never submits the small-truck rate`, async ({ page }) => {
    let payload: Record<string, unknown> | undefined;
    await page.route('https://api.web3forms.com/submit', async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Reject optional' }).click();
    const form = page.locator('#quote-form');
    await form.locator('[name="move_scope"]').selectOption('House move');
    await form.locator('[name="crew_package"]').selectOption({ index: 1 });
    await form.locator('[name="move_scope"]').selectOption(scope);
    await expect(form.locator('option[data-package="small"]')).toHaveJSProperty('disabled', true);
    await form.locator('[name="name"]').fill('QA fixture');
    await form.locator('[name="email"]').fill('qa@example.com');
    await form.locator('[name="phone"]').fill('0400000000');
    for (const name of ['pickup_suburb', 'dropoff_suburb']) await form.locator(`[name="${name}"]`).fill('Norwood');
    await form.locator('[name="move_size"]').selectOption({ index: 1 });
    await form.locator('button[type="submit"]').click();
    await expect.poll(() => payload?.move_scope).toBe(scope);
    const sent = payload as unknown as Record<string, unknown>;
    expect(`${sent.crew_package} ${sent.published_rate} ${sent.truck_preference}`).not.toMatch(/small|71\.50/i);
  });
}

test('the contact form disables the small-truck choice for office and interstate moves', async ({ page }) => {
  await page.goto('/contact-us/');
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const radio = page.locator('input[type="radio"][name="crew_package"]').first();
  const scope = page.locator('form[data-quote-form="quote"] [name="move_scope"]').first();
  for (const value of ['interstate-removal', 'office-relocation']) {
    await scope.selectOption('house-removal');
    await radio.check();
    await scope.selectOption(value);
    await expect(radio).toBeDisabled();
    await expect(radio).not.toBeChecked();
  }
  await scope.selectOption('house-removal');
  await expect(radio).toBeEnabled();
});
