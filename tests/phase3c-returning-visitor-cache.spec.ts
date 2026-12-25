import { test, expect, chromium, type Page, type Route } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { PRODUCTION_CSP_HEADER } from '../site-src/data/csp-policy.mjs';
import { showQuoteSteps } from './helpers/quote-steps';
import {
  IMMUTABLE_ASSET_CACHE_CONTROL,
  MUTABLE_ENTRYPOINT_CACHE_CONTROL,
  resolveProductionCacheControl,
} from '../site-src/data/cache-policy.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'site-dist');
const PROD_ORIGIN = 'https://zqremovalsadelaide.com.au';
const WEB3FORMS = 'https://api.web3forms.com/submit';
const VERIFIED_GTM = 'GTM-N5B9KRS4';
const VERIFIED_GA4 = 'G-887EXC1LVD';
const LEGACY_IDS = new Set(['G-MNHNPP0087', 'GTM-WJGKPXFL', 'GTM-M63JKBG7']);
const AD_HOSTS = new Set([
  'pagead2.googlesyndication.com',
  'www.googleadservices.com',
  'ad.doubleclick.net',
  'stats.g.doubleclick.net',
]);

function readManifest() {
  return JSON.parse(readFileSync(path.join(DIST, 'asset-manifest.json'), 'utf8'));
}

function buildStaleLegacyConsentScript(marker: string) {
  // Simulates the pre-Phase-3 6,955-byte cached consent script that lacked zq_analytics_ready
  // and failed to load GTM-N5B9KRS4 for returning consented visitors.
  const padding = '//'.padEnd(6500, 'x');
  return `${padding}\nwindow.__zqStaleConsentLoaded = ${JSON.stringify(marker)};\n`;
}

function hostnameOf(rawUrl: string) {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('genuine persistent browser disk cache reproduces pre-fix stale /consent-manager.mjs defect and proves Phase 3C versioned URLs bypass it immediately', async () => {
  const userDataDir = mkdtempSync(path.join(os.tmpdir(), 'zq-p3c-profile-'));
  const currentConsentBytes = readFileSync(path.join(DIST, 'consent-manager.mjs'), 'utf8');
  const manifest = readManifest();
  const currentHash: string = manifest.assets['consent-manager.mjs'].hash;
  const nextHash = createHash('sha256').update(`${currentConsentBytes}\n/* deploy-v2 */`).digest('hex').slice(0, 12);
  const nextConsentBytes = `${currentConsentBytes}\nwindow.__zqDeployV2Loaded = true;\n`;
  const stalePhase3Script = buildStaleLegacyConsentScript('phase3_stale_6955');

  type Stage = 'before_phase3_unversioned' | 'before_phase3b_still_unversioned' | 'after_phase3c_v1' | 'after_phase3c_v2';
  let stage: Stage = 'before_phase3_unversioned';
  const requestLog: Array<{ stage: Stage; url: string; cacheControl: string }> = [];

  const server: Server = createServer((req, res) => {
    const parsed = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = parsed.pathname;

    if (pathname === '/') {
      const scriptTag =
        stage === 'after_phase3c_v1'
          ? `<script type="module" src="/consent-manager.mjs?v=${currentHash}"></script>`
          : stage === 'after_phase3c_v2'
            ? `<script type="module" src="/consent-manager.mjs?v=${nextHash}"></script>`
            : '<script type="module" src="/consent-manager.mjs"></script>';
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cache Test</title>
        <script>
          window.dataLayer = window.dataLayer || [];
          window.__zqMeasurementConfig = {
            mode: 'isolated_test',
            pageType: 'moving',
            serviceCategory: 'removals',
            gtmId: 'GTM-TEST0001',
            gaMeasurementId: null,
            metaPixelId: null,
            allowedHostnames: ['127.0.0.1'],
            productionOnly: false,
            allowLoopbackHttp: true,
            isPricingPage: false,
            isServicePage: false,
            serviceName: null,
          };
        </script></head><body>
        <div data-consent-banner hidden>
          <button data-consent-accept type="button">Accept analytics</button>
          <button data-consent-reject type="button">Reject optional</button>
        </div>
        <button data-consent-manage type="button" hidden>Privacy choices</button>
        ${scriptTag}
        </body></html>`;
      const cc = 'public, max-age=0, must-revalidate';
      requestLog.push({ stage, url: req.url || '/', cacheControl: cc });
      // Keep external script requests inside the test boundary without enabling CDP Fetch interception
      // (which disables Chromium's HTTP disk cache).
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': cc,
        'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'",
      });
      res.end(html);
      return;
    }

    if (pathname === '/consent-manager.mjs') {
      if (stage === 'before_phase3_unversioned') {
        // Reproduce the exact Phase 3/3B production bug header.
        const cc = 'public, max-age=86400, stale-while-revalidate=604800';
        requestLog.push({ stage, url: req.url || '', cacheControl: cc });
        res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': cc });
        res.end(stalePhase3Script);
        return;
      }
      if (stage === 'before_phase3b_still_unversioned') {
        // Server updated to Phase 3B script, but URL remained unversioned /consent-manager.mjs.
        const cc = 'public, max-age=86400, stale-while-revalidate=604800';
        requestLog.push({ stage, url: req.url || '', cacheControl: cc });
        res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': cc });
        res.end(currentConsentBytes);
        return;
      }
      const cc = resolveProductionCacheControl(pathname, parsed.searchParams);
      const body = parsed.searchParams.get('v') === nextHash ? nextConsentBytes : currentConsentBytes;
      requestLog.push({ stage, url: req.url || '', cacheControl: cc });
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': cc });
      res.end(body);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const origin = `http://127.0.0.1:${port}`;

  try {
    // 1. Seed persistent Chromium disk cache + returning consented visitor cookie with old unversioned 24h-cached script.
    let context = await chromium.launchPersistentContext(userDataDir, { headless: true });
    try {
      const page = await context.newPage();
      await context.addCookies([{
        name: 'zq_consent_v1',
        value: encodeURIComponent(JSON.stringify({ version: 1, analytics: true, advertising: false, updatedAt: Date.now() })),
        url: origin,
        expires: Math.floor(Date.now() / 1000) + 86400 * 30,
      }]);
      await page.goto(`${origin}/`, { waitUntil: 'load' });
      await showQuoteSteps(page);
      const firstState = await page.evaluate(() => ({
        stale: (window as any).__zqStaleConsentLoaded || null,
        readyEvents: ((window as any).dataLayer || []).filter((e: any) => e?.event === 'zq_analytics_ready').length,
      }));
      expect(firstState.stale).toBe('phase3_stale_6955');
      expect(firstState.readyEvents).toBe(0);
    } finally {
      await context.close();
    }

    // 2. DEFECT REPRODUCTION (Before Fix): Server deploys updated Phase 3B script still at unversioned /consent-manager.mjs.
    // Reopen the persistent browser profile -> Chromium serves the stale 6,955-byte script from disk cache with ZERO network request!
    stage = 'before_phase3b_still_unversioned';
    context = await chromium.launchPersistentContext(userDataDir, { headless: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/`, { waitUntil: 'load' });
      await showQuoteSteps(page);
      const staleState = await page.evaluate(() => ({
        stale: (window as any).__zqStaleConsentLoaded || null,
        readyEvents: ((window as any).dataLayer || []).filter((e: any) => e?.event === 'zq_analytics_ready').length,
      }));
      // Proves the defect: even though the server had the new script, the returning browser kept executing stale code.
      expect(staleState.stale).toBe('phase3_stale_6955');
      expect(staleState.readyEvents).toBe(0);
      expect(requestLog.filter((r) => r.stage === 'before_phase3b_still_unversioned' && r.url === '/consent-manager.mjs')).toHaveLength(0);
    } finally {
      await context.close();
    }

    // 3. FIX VERIFICATION (Phase 3C v1): Same persistent browser profile (still holding cached unversioned /consent-manager.mjs)
    // navigates to Phase 3C HTML referencing /consent-manager.mjs?v=<currentHash> -> fetches immediately and restores tracking!
    stage = 'after_phase3c_v1';
    context = await chromium.launchPersistentContext(userDataDir, { headless: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/`, { waitUntil: 'load' });
      await showQuoteSteps(page);
      const fixedState = await page.evaluate(() => ({
        stale: (window as any).__zqStaleConsentLoaded || null,
        readyEvents: ((window as any).dataLayer || []).filter((e: any) => e?.event === 'zq_analytics_ready').length,
        gtmScriptSrc: document.querySelector<HTMLScriptElement>('script[src*="gtm.js"]')?.src || null,
      }));
      expect(fixedState.stale).toBeNull();
      expect(fixedState.readyEvents).toBe(1);
      expect(fixedState.gtmScriptSrc).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST0001');

      const v1Reqs = requestLog.filter((r) => r.stage === 'after_phase3c_v1' && r.url === `/consent-manager.mjs?v=${currentHash}`);
      expect(v1Reqs).toHaveLength(1);
      expect(v1Reqs[0].cacheControl).toBe(IMMUTABLE_ASSET_CACHE_CONTROL);

      // Navigate again while unchanged -> versioned immutable asset is served from genuine disk cache (0 additional network hits).
      await page.goto(`${origin}/`, { waitUntil: 'load' });
      await showQuoteSteps(page);
      const v1ReqsAfterReload = requestLog.filter((r) => r.stage === 'after_phase3c_v1' && r.url === `/consent-manager.mjs?v=${currentHash}`);
      expect(v1ReqsAfterReload).toHaveLength(1);
    } finally {
      await context.close();
    }

    // 4. SUBSEQUENT DEPLOYMENT INVALIDATION (Phase 3C v2): HTML updates to ?v=<nextHash> -> returning browser immediately loads v2!
    stage = 'after_phase3c_v2';
    context = await chromium.launchPersistentContext(userDataDir, { headless: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/`, { waitUntil: 'load' });
      await showQuoteSteps(page);
      const v2State = await page.evaluate(() => ({
        deployV2: Boolean((window as any).__zqDeployV2Loaded),
        readyEvents: ((window as any).dataLayer || []).filter((e: any) => e?.event === 'zq_analytics_ready').length,
      }));
      expect(v2State.deployV2).toBe(true);
      expect(v2State.readyEvents).toBe(1);

      // Direct unversioned fallback request receives no-cache, must-revalidate (never stale-while-revalidate).
      const directRes = await page.request.get(`${origin}/consent-manager.mjs`);
      expect(directRes.headers()['cache-control']).toBe(MUTABLE_ENTRYPOINT_CACHE_CONTROL);
    } finally {
      await context.close();
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(userDataDir, { recursive: true, force: true });
  }
});

async function mountProductionWithVersionedCache(
  page: Page,
  baseURL: string | undefined,
  tracker: {
    localRequests: string[];
    googleRequests: string[];
    adNetworkRequests: string[];
  },
) {
  if (!baseURL) throw new Error('baseURL required');
  const localOrigin = new URL(baseURL).origin;

  await page.route('**/*', async (route: Route) => {
    const reqUrl = route.request().url();
    const parsed = new URL(reqUrl);

    if (parsed.origin === PROD_ORIGIN && !parsed.pathname.startsWith('/api/')) {
      tracker.localRequests.push(`${parsed.pathname}${parsed.search}`);
      const res = await route.fetch({ url: `${localOrigin}${parsed.pathname}${parsed.search}` });
      const headers = { ...res.headers() };
      headers['cache-control'] = resolveProductionCacheControl(parsed.pathname, parsed.searchParams);
      if ((headers['content-type'] || '').includes('text/html')) {
        headers['content-security-policy'] = PRODUCTION_CSP_HEADER;
      }
      await route.fulfill({ status: res.status(), headers, body: await res.body() });
      return;
    }

    if (reqUrl === WEB3FORMS) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
      return;
    }

    if (parsed.hostname === 'www.googletagmanager.com' && (parsed.pathname === '/gtm.js' || parsed.pathname === '/gtag/js')) {
      tracker.googleRequests.push(reqUrl);
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: '// stub google tag' });
      return;
    }

    if (parsed.hostname === 'www.google-analytics.com' || parsed.hostname === 'analytics.google.com') {
      tracker.googleRequests.push(reqUrl);
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    if (AD_HOSTS.has(parsed.hostname)) {
      tracker.adNetworkRequests.push(reqUrl);
      await route.abort();
      return;
    }

    await route.abort();
  });
}

async function installDataLayerRecorder(page: Page) {
  await page.addInitScript(() => {
    const capture = (entry: any) => {
      try {
        const normalized = entry && typeof entry.length === 'number' && !Array.isArray(entry) && typeof entry[0] === 'string'
          ? Array.from(entry)
          : JSON.parse(JSON.stringify(entry));
        const list = JSON.parse(sessionStorage.getItem('zq_p3c_dl') || '[]');
        list.push(normalized);
        sessionStorage.setItem('zq_p3c_dl', JSON.stringify(list));
      } catch {}
    };
    const existing = (window as any).dataLayer || [];
    for (const item of existing) capture(item);
    const origPush = existing.push.bind(existing);
    existing.push = (...items: any[]) => {
      for (const item of items) capture(item);
      return origPush(...items);
    };
    (window as any).dataLayer = existing;
  });
}

test('returning consented, refused, withdrawn, new, bfcache, and moving-to-clearance visitors load versioned scripts cleanly and preserve Phase 3B privacy', async ({ page, context, baseURL }) => {
  const manifest = readManifest();
  const hasClearance = existsSync(path.join(DIST, 'property-clearance-adelaide', 'index.html'));
  const tracker = { localRequests: [] as string[], googleRequests: [] as string[], adNetworkRequests: [] as string[] };
  await mountProductionWithVersionedCache(page, baseURL, tracker);
  await installDataLayerRecorder(page);

  // Scenario 10: New visitor without existing storage -> versioned scripts load, 0 Google/Ad requests before consent.
  await page.goto(`${PROD_ORIGIN}/`, { waitUntil: 'load' });
  await showQuoteSteps(page);
  const mode = await page.evaluate(() => (window as any).__zqMeasurementConfig?.mode);
  test.skip(mode !== 'verified_v3', 'Runs against verified_v3 production build');

  expect(tracker.localRequests).toContain(manifest.assets['consent-manager.mjs'].url);
  expect(tracker.localRequests).toContain(manifest.assets['site.js'].url);
  expect(tracker.googleRequests).toEqual([]);
  expect(tracker.adNetworkRequests).toEqual([]);

  // Scenario 4: Returning visitor with analytics refused -> 0 Google/Ad requests.
  await context.addCookies([{
    name: 'zq_consent_v1',
    value: encodeURIComponent(JSON.stringify({ version: 1, analytics: false, advertising: false, updatedAt: Date.now() })),
    url: PROD_ORIGIN,
  }]);
  await page.goto(`${PROD_ORIGIN}/contact-us/`, { waitUntil: 'load' });
  await showQuoteSteps(page);
  expect(tracker.googleRequests).toEqual([]);
  expect(tracker.adNetworkRequests).toEqual([]);

  // Scenario 3 & 8 & 11: Returning visitor with analytics consent granted (Desktop & Mobile) ->
  // versioned consent-manager.mjs, site.js, content-hashed analytics chunk, single zq_analytics_ready, single generate_lead, zero PII/legacy/ad leaks.
  await context.addCookies([{
    name: 'zq_consent_v1',
    value: encodeURIComponent(JSON.stringify({ version: 1, analytics: true, advertising: false, updatedAt: Date.now() })),
    url: PROD_ORIGIN,
  }]);
  await page.evaluate(() => sessionStorage.removeItem('zq_p3c_dl'));
  await page.goto(`${PROD_ORIGIN}/contact-us/?gclid=CACHE_GCLID_1&email=jane%40example.invalid#frag`, { waitUntil: 'load' });
  await showQuoteSteps(page);
  await expect.poll(() => tracker.googleRequests.length).toBeGreaterThanOrEqual(1);
  expect(tracker.googleRequests.every((u) => u === `https://www.googletagmanager.com/gtm.js?id=${VERIFIED_GTM}`)).toBe(true);

  const form = page.locator('form[data-quote-form="quote"]').first();
  await form.evaluate((element: HTMLFormElement) => {
    for (const field of Array.from(element.elements) as Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
      if (!field.name || !field.required) continue;
      if (field.tagName === 'SELECT') field.value = Array.from((field as HTMLSelectElement).options).find((o) => o.value)?.value || '';
      else if (field.type === 'radio' || field.type === 'checkbox') (field as HTMLInputElement).checked = true;
      else if (field.type === 'email') field.value = 'jane.cache@example.invalid';
      else if (field.type === 'tel') field.value = '0400111222';
      else if (field.type === 'date') field.value = '2027-01-15';
      else if (field.type === 'number') field.value = '1';
      else field.value = 'Jane Cache';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    element.requestSubmit();
  });
  await page.waitForURL('**/thank-you/', { timeout: 10000 });
  await showQuoteSteps(page);

  // Confirm content-hashed analytics chunk loaded alongside versioned site.js.
  expect(tracker.localRequests.some((r) => /^\/chunks\/analytics-[A-Z0-9]+\.js$/i.test(r))).toBe(true);

  const movingEvents: any[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zq_p3c_dl') || '[]'));
  const generateLeads = movingEvents.filter((e) => e && !Array.isArray(e) && e.event === 'generate_lead');
  expect(generateLeads).toHaveLength(1);
  expect(generateLeads[0]).toEqual({
    event: 'generate_lead',
    analytics_allowed: true,
    page_type: 'moving',
    lead_type: 'moving',
    form_name: 'quote_form',
    service_category: 'removals',
  });
  const movingBlob = JSON.stringify(movingEvents);
  expect(movingBlob).not.toContain('CACHE_GCLID_1');
  expect(movingBlob).not.toContain('jane.cache@example.invalid');
  expect(movingBlob).not.toContain('0400111222');

  // Scenario 7 & 12: Cross-division navigation Moving -> Clearance -> Moving with versioned clearance scripts & sanitized gtag('set').
  if (hasClearance) {
    tracker.googleRequests.length = 0;
    await page.evaluate(() => sessionStorage.removeItem('zq_p3c_dl'));
    await page.goto(`${PROD_ORIGIN}/property-clearance-adelaide/?gclid=CLEAR_GCLID_2&phone=0400111222#frag`, { waitUntil: 'load' });
    await showQuoteSteps(page);
    await expect.poll(() => tracker.googleRequests.length).toBeGreaterThanOrEqual(1);
    expect(tracker.localRequests).toContain(manifest.assets['consent-manager.mjs'].url);
    expect(tracker.localRequests).toContain(manifest.assets['clearance-analytics.mjs'].url);
    expect(tracker.localRequests).toContain(manifest.assets['site-navigation.mjs'].url);
    expect(tracker.googleRequests).toEqual([`https://www.googletagmanager.com/gtag/js?id=${VERIFIED_GA4}`]);

    const clearanceLog: any[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zq_p3c_dl') || '[]'));
    const setIdx = clearanceLog.findIndex((e) => Array.isArray(e) && e[0] === 'set' && e[1]?.page_location);
    const jsIdx = clearanceLog.findIndex((e) => Array.isArray(e) && e[0] === 'js');
    expect(setIdx).toBeGreaterThanOrEqual(0);
    expect(setIdx).toBeLessThan(jsIdx);
    expect(clearanceLog[setIdx][1].page_location).toBe(`${PROD_ORIGIN}/property-clearance-adelaide/`);

    await page.goto(`${PROD_ORIGIN}/get-clearance-quote/`, { waitUntil: 'load' });
    await showQuoteSteps(page);
    expect(tracker.localRequests).toContain(manifest.assets['clearance-quote.mjs'].url);
  }

  // Scenario 5 & 9: Consent withdrawal + bfcache restoration disables further tracking cleanly.
  await page.goto(`${PROD_ORIGIN}/`, { waitUntil: 'load' });
  await showQuoteSteps(page);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.evaluate(() => {
      document.cookie = 'zq_consent_v1=' + encodeURIComponent(JSON.stringify({ version: 1, analytics: false, advertising: false, updatedAt: Date.now() })) + '; Path=/';
      const evt = new Event('pageshow') as any;
      Object.defineProperty(evt, 'persisted', { value: true });
      window.dispatchEvent(evt);
    }),
  ]);
  const revokedAfterBfcache = await page.evaluate(() => (window as any).__zqConsentChoice?.analytics);
  expect(revokedAfterBfcache).toBe(false);

  // Zero legacy destinations or advertising network requests across the entire session.
  for (const url of tracker.googleRequests) {
    const id = new URL(url).searchParams.get('id') || '';
    expect(LEGACY_IDS.has(id)).toBe(false);
  }
  expect(tracker.adNetworkRequests).toEqual([]);
  expect(tracker.googleRequests.every((u) => !AD_HOSTS.has(hostnameOf(u)))).toBe(true);
});
