import { test, expect, devices } from '@playwright/test';
import { externalRequests } from './helpers/server';
import { showQuoteSteps } from './helpers/quote-steps';

// The calculator folds on phones; open it the way a visitor would.
async function openCalculator(page: import('@playwright/test').Page) {
  const fold = page.locator('#calculator [data-phone-fold] > summary');
  if (await fold.isVisible() && await page.locator('#calculator [data-phone-fold]').getAttribute('open') === null) await fold.click();
}


test.beforeEach(async ({ page, baseURL }) => {
  // Only local assets and explicitly mocked endpoints may receive requests.
  await page.route(externalRequests(baseURL), route => route.abort());
});

test('submit artwork survives initial pageshow, rejected submission and history restoration', async ({ page }) => {
  await page.route('https://api.web3forms.com/submit', route => route.fulfill({ json: { success: false, message: 'Fixture rejected' } }));
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
  await expect(page.locator('form[data-quote-form="quote"]')).toHaveCount(1);
  const form = page.locator('#quote-form');
  const button = form.locator('button[type="submit"]');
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
  await showQuoteSteps(page);
  await openCalculator(page);
  await expect(page.locator('#calcTotalM3')).toHaveText('0.0');
  await page.locator('label:has(#scope-local)').click();
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Glenelg');
  await page.locator('.calculator-builder summary').click();
  const increase = page.locator('.calc-step-btn[aria-label^="Increase"]').first();
  await increase.click();
  const volume = Number(await page.locator('#calcTotalM3').textContent());
  expect(volume).toBeGreaterThan(0);
  await increase.click();
  await expect(page.locator('#calcTotalM3')).toHaveText((volume * 2).toFixed(1));
  const beforePacking = await page.locator('#calcTotalCostRange').textContent();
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
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);

  const form = page.locator('form#quote-form');
  const message = form.locator('[name="message"]');
  const pick = (key: string) => form.locator(`input[name="crew_package"][data-package="${key}"]`).check();
  await expect(page.locator('#attachedInventoryBanner')).toBeVisible();
  await expect(message).toHaveValue(/Selected items:/);
  const inventory = await form.locator('[name="attached_inventory"]').inputValue();
  // The estimate is attached only once the customer confirms a local move.
  await expect(message).not.toHaveValue(/Local estimate/);
  await form.locator('[name="move_scope"]').selectOption('house-removal');
  await pick('large2');
  await expect(message).toHaveValue(/2 – 3 hours moving, 3 hours billable moving time · Hourly rate \$165 per hour inc GST \(\$150 ex GST\) · Call-out 1 hour · \$165 inc GST \(\$150 ex GST\) · Ex GST \$600 · GST \$60 · Total \$660 inc GST/);
  await expect(message).toHaveValue(/Packing: [^\]]*quoted separately/);
  await expect(message).not.toHaveValue(/quoted separately\), quoted separately/);
  await pick('large3');
  await expect(message).not.toHaveValue(/Local estimate/);
  await pick('large2');
  await expect(message).toHaveValue(/Total \$660/);
  await form.locator('[name="move_scope"]').selectOption('packing-service');
  await expect(message).not.toHaveValue(/Local estimate/);
  await expect(form.locator('[name="published_rate"]')).toHaveValue('Written quote required');
  await form.locator('[name="move_scope"]').selectOption('interstate-removal');
  await expect(message).toHaveValue(/Attached Inventory:/);
  await expect(message).not.toHaveValue(/Local estimate|Total \$660/);
  await form.locator('[name="move_scope"]').selectOption('house-removal');
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements)) {
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement) || !field.required || field.type === 'radio') continue;
      if (field instanceof HTMLSelectElement) field.value ||= Array.from(field.options).find(option => option.value)?.value || '';
      else if (field.type === 'checkbox') field.checked = true;
      else field.value ||= field.type === 'email' ? 'qa@example.com' : field.type === 'tel' ? '0400000000' : field.type === 'date' ? '2099-01-01' : 'QA fixture';
    }
    element.requestSubmit();
  });
  await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
  expect(payload?.attached_inventory).toBe(inventory);
  expect(payload?.message).toContain('Selected items:');
  expect(payload?.pickup_suburb).toBe('Norwood');
});

test('service-area filters and route selection produce usable quote inputs', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('#suburbs > details > summary').click();
  await page.locator('.suburb-tab[data-region="east"]').click();
  await expect(page.locator('.suburb-tab[data-region="east"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.suburb-tab[data-region="all"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#suburbsGrid .zq-suburb-card')).toHaveCount(2);
  const norwood = page.locator('#suburbsGrid .zq-suburb-card').filter({ hasText: 'Norwood' });
  await expect(norwood.locator('a')).toHaveAttribute('href', '/removalists-norwood/');
  await norwood.getByRole('button', { name: 'Select for Quote' }).click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(page.locator('#quote-form [name="pickup_suburb"]')).toHaveValue('Norwood');
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('#interstate > details > summary').click();
  await page.locator('#route-tab-syd').click();
  await expect(page.locator('#route-tab-syd')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#route-tab-mel')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#routeDetailPanel')).toContainText('Sydney');
});

test('quick estimator changes rates and transfers the chosen move into the quote', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.locator('.hero-size-btn[data-size="2"]').click();
  await expect(page.locator('#heroEstPrice')).toContainText('$97.90 / 30 min inc GST');
  await page.locator('label:has(#scope-interstate)').click();
  await expect(page.locator('#scope-interstate')).toBeChecked();
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Melbourne');
  await page.locator('.hero-transfer-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(page.locator('#quote-form [name="pickup_suburb"]')).toHaveValue('Norwood');
  await expect(page.locator('#quote-form [name="dropoff_suburb"]')).toHaveValue('Melbourne');
  await expect(page.locator('#quote-form [name="move_scope"]')).toHaveValue('interstate-removal');
  await expect(page.locator('#quote-form [name="move_size"]')).toHaveValue('4-plus-bedroom');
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
    await showQuoteSteps(page);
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
    await page.locator('label:has(#scope-local)').click();
    await page.locator('#heroCrew').selectOption('large3');
    await expect(page.locator('#heroEstPrice')).toHaveText('$97.90 / 30 min inc GST ($89 ex GST)');
    await page.locator('label:has(#scope-office)').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('Written quote required');
    await expect(page.locator('#heroEstMinimum')).toBeHidden();
    await page.locator('label:has(#scope-interstate)').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('Route-specific quote required');
    await expect(page.locator('#heroEstMinimum')).toBeHidden();
    await page.locator('label:has(#scope-local)').click();
    await expect(page.locator('#heroEstPrice')).toHaveText('$97.90 / 30 min inc GST ($89 ex GST)');
    await page.locator('#heroPickup').fill('Norwood');
    await page.locator('#heroDropoff').fill('Glenelg');
    await page.locator('.hero-transfer-btn').click();
    await page.waitForURL('**/contact-us/#quote-form');
    await showQuoteSteps(page);
    const form = page.locator('form#quote-form');
    const choice = (key: string) => form.locator(`input[name="crew_package"][data-package="${key}"]`);
    await expect(choice('large3')).toBeChecked();
    await choice('small').check();
    await expect(form.locator('[name="published_rate"]')).toHaveValue(/\$71\.50/);
    await form.locator('[name="name"]').fill('QA fixture');
    await form.locator('[name="email"]').fill('qa@example.com');
    await form.locator('[name="phone"]').fill('0400000000');
    for (const [name, value] of Object.entries({ move_scope: 'house-removal', property_type: 'house', move_size: '2-bedroom', packing_required: 'not-sure', pickup_access: 'not-sure', dropoff_access: 'not-sure' })) {
      await form.locator(`[name="${name}"]`).selectOption(value);
    }
    await expect(form.locator('.quote-review')).toBeHidden();
    expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-form-feedback]')).toContainText('Fixture rejected');
    expect(payload?.crew_package).toContain('Small truck');
    expect(payload?.crew_request).toBe('Crew confirmed with quote');
    for (const [key, rate, crew, moveSize] of [
      ['large2', '$82.50 / 30 min inc GST ($75 ex GST)', '2 movers', '3-bedroom'],
      ['large3', '$97.90 / 30 min inc GST ($89 ex GST)', '3 movers', '4-plus-bedroom'],
    ]) {
      await form.locator('[name="move_size"]').selectOption(moveSize);
      await choice(key).check();
      await form.locator('button[type="submit"]').click();
      await expect.poll(() => String(payload?.published_rate)).toContain(rate.split(' ')[0]);
      expect(payload?.crew_request).toBe(crew);
    }
    await form.locator('[name="move_scope"]').selectOption('interstate-removal');
    await form.locator('button[type="submit"]').click();
    await expect.poll(() => payload?.published_rate).toBe('Route-specific quote required');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/');
    await showQuoteSteps(page);
    const section = page.locator('#truck-selection');
    await section.scrollIntoViewIfNeeded();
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
  });
}

test('truck artwork zooms on desktop pointer hover', async ({ browser, browserName, baseURL }) => {
  const context = await browser.newContext({
    ...devices[browserName === 'webkit' ? 'Desktop Safari' : browserName === 'firefox' ? 'Desktop Firefox' : 'Desktop Chrome'],
    viewport: { width: 1920, height: 900 },
    reducedMotion: 'no-preference',
    ignoreHTTPSErrors: true,
  });
  try {
    await context.route(externalRequests(baseURL), route => route.abort());
    const page = await context.newPage();
    await page.goto(baseURL + '/');
    await showQuoteSteps(page);
    await expect(page.getByRole('button', { name: 'Reject optional' })).toBeVisible();
    await page.getByRole('button', { name: 'Reject optional' }).click();
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(true);
    const card = page.locator('#truck-selection .truck-card-large');
    const artwork = card.locator('.truck-photo img');
    await card.scrollIntoViewIfNeeded();
    const scale = () => artwork.evaluate(img => new DOMMatrixReadOnly(getComputedStyle(img).transform).a);
    await expect.poll(scale).toBe(1);
    await card.hover();
    await expect(artwork).toHaveCSS('transition-duration', '0.65s');
    await expect.poll(scale).toBeCloseTo(1.035, 3);
  } finally {
    await context.close();
  }
});

test('truck cards reveal with a stagger and remain visible without scripting', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await showQuoteSteps(page);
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
  await showQuoteSteps(fallback);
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
    await showQuoteSteps(page);
    await openCalculator(page);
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
  await showQuoteSteps(page);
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
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  const small = page.getByRole('radio', { name: /Small truck/i });
  await small.click();
  await page.locator('label:has(#scope-office)').click();
  await expect(page.locator('#heroEstPrice')).not.toContainText('$71.50');
  await expect(small).toBeDisabled();
  await page.locator('.hero-size-btn[data-size="0"]').click();
  await expect(page.locator('#heroEstPrice')).not.toContainText('$71.50');
  await page.locator('label:has(#scope-local)').click();
  await expect(small).toBeEnabled();
});

test('eligible local small-truck rate transfers to the quote', async ({ page }) => {
  await page.goto('/');
  await showQuoteSteps(page);
  await page.getByRole('button', { name: 'Reject optional' }).click();
  await page.locator('label:has(#scope-office)').click();
  await page.locator('label:has(#scope-local)').click();
  await page.getByRole('radio', { name: /Small truck/i }).click();
  await page.locator('#heroPickup').fill('Norwood');
  await page.locator('#heroDropoff').fill('Glenelg');
  await page.locator('.hero-transfer-btn').click();
  await page.waitForURL('**/contact-us/#quote-form');
  await showQuoteSteps(page);
  await expect(page.locator('#quote-form [name="published_rate"]')).toHaveValue(/\$71\.50/);
});

for (const scope of ['interstate-removal', 'office-relocation']) {
  test(`${scope} enquiry never submits the small-truck rate`, async ({ page }) => {
    let payload: Record<string, unknown> | undefined;
    await page.route('https://api.web3forms.com/submit', async route => {
      payload = route.request().postDataJSON();
      await route.fulfill({ json: { success: false, message: 'Fixture rejected' } });
    });
    await page.goto('/contact-us/');
    await showQuoteSteps(page);
    await page.getByRole('button', { name: 'Reject optional' }).click();
    const form = page.locator('form#quote-form');
    const small = form.locator('input[name="crew_package"][data-package="small"]');
    await form.locator('[name="move_scope"]').selectOption('house-removal');
    await small.check();
    await form.locator('[name="move_scope"]').selectOption(scope);
    await expect(small).toBeDisabled();
    await form.locator('input[name="crew_package"][data-package="large2"]').check();
    await form.locator('[name="name"]').fill('QA fixture');
    await form.locator('[name="email"]').fill('qa@example.com');
    await form.locator('[name="phone"]').fill('0400000000');
    for (const name of ['pickup_suburb', 'dropoff_suburb']) await form.locator(`[name="${name}"]`).fill('Norwood');
    for (const [name, value] of Object.entries({ property_type: 'house', move_size: '2-bedroom', packing_required: 'not-sure', pickup_access: 'not-sure', dropoff_access: 'not-sure' })) {
      await form.locator(`[name="${name}"]`).selectOption(value);
    }
    await form.locator('button[type="submit"]').click();
    await expect.poll(() => payload?.move_scope).toBe(scope);
    const sent = payload as unknown as Record<string, unknown>;
    expect(`${sent.crew_package} ${sent.published_rate} ${sent.truck_preference}`).not.toMatch(/small|71\.50/i);
  });
}

test('the contact form disables the small-truck choice for office and interstate moves', async ({ page }) => {
  await page.goto('/contact-us/');
  await showQuoteSteps(page);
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

test('load preview follows the estimate and clears with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await showQuoteSteps(page);
  await openCalculator(page);
  const message = page.locator('.calc-preview [role=status]');
  await expect(message).toContainText('very empty');
  await expect(page.locator('.calc-meter-row')).toBeHidden();
  await page.locator('.calculator-builder summary').click();
  const add = page.getByRole('button', { name: 'Increase 3-Seater Lounge Sofa' });
  await add.click();
  const cargo = page.locator('.calc-cargo path');
  await expect(cargo).toHaveCount(1);
  await expect(cargo.first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.calc-load')).toHaveCSS('transition-duration', '0s');
  await expect(message).toContainText('Plenty');
  await expect(page.locator('#calcTruckFillPct')).toContainText('11%');
  await page.getByRole('button', { name: 'Decrease 3-Seater Lounge Sofa' }).click();
  await expect(cargo).toHaveCount(0);
  for (let i = 1; i <= 30; i++) {
    await add.press('Enter');
    if (i === 4) await expect(message).toContainText('Looking good');
    if (i === 19) await expect(message).toContainText('Nearly full');
  }
  await expect(message).toContainText('Over capacity');
  await openCalculator(page);
  await page.locator('[data-calc-preset=clear]').click();
  await expect(cargo).toHaveCount(0);
});

test.describe('static content', () => {
  test.use({ javaScriptEnabled: false });
  test('FAQ links directly to a usable quote path without chat', async ({ page }) => {
    await page.goto('/');
    await showQuoteSteps(page);
    await expect(page.locator('[onclick*="toggleZqChat"]')).toHaveCount(0);
    await expect(page.locator('#frequently-asked-questions a[href*="quote"]').first()).toBeVisible();
    await expect(page.locator('#calculator h2')).toBeVisible();
  });
});
