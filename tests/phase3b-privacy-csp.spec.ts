import { test, expect, type Page, type Route } from '@playwright/test';
import { PRODUCTION_CSP_HEADER } from '../site-src/data/csp-policy.mjs';
import { showQuoteSteps } from './helpers/quote-steps';

const PROD_ORIGIN = 'https://zqremovalsadelaide.com.au';
const WEB3FORMS = 'https://api.web3forms.com/submit';

const DIRTY_QUERY = [
  'gclid=TEST_GCLID_001',
  'gbraid=TEST_GBRAID_001',
  'wbraid=TEST_WBRAID_001',
  'dclid=TEST_DCLID_001',
  'fbclid=TEST_FBCLID_001',
  'msclkid=TEST_MSCLKID_001',
  'name=Jane%20Synthetic',
  'email=jane.synthetic%40example.invalid',
  'phone=0400111222',
  'address=12%20Secret%20Lane',
  'pickup=Burnside',
  'destination=Glenelg',
  'customer=VIP_99',
  'notes=Gate%20code%209876',
  'token=tok_secret_123',
  'session=sess_secret_456',
  'submission_id=3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14',
  'unknown_arbitrary=sensitive_value_xyz',
  'email=duplicate%40example.invalid',
  'utm_source=google',
  'utm_campaign=adelaide_local',
  'utm_term=jane%40example.invalid',
].join('&') + '#private-fragment';

const FORBIDDEN_MARKERS = [
  'TEST_GCLID_001',
  'TEST_GBRAID_001',
  'TEST_WBRAID_001',
  'TEST_DCLID_001',
  'TEST_FBCLID_001',
  'TEST_MSCLKID_001',
  'Jane',
  'jane.synthetic',
  '0400111222',
  'Secret',
  'Burnside',
  'Glenelg',
  'VIP_99',
  '9876',
  'tok_secret_123',
  'sess_secret_456',
  '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14',
  'sensitive_value_xyz',
  'private-fragment',
  'ref_secret_tok',
];

async function mountWithProductionCsp(
  page: Page,
  baseURL: string | undefined,
  {
    onAdRequestReachedNetwork,
    onGaRequest,
  }: {
    onAdRequestReachedNetwork?: (url: string) => void;
    onGaRequest?: (url: string) => void;
  } = {},
) {
  if (!baseURL) throw new Error('baseURL required');
  const localOrigin = new URL(baseURL).origin;

  await page.route('**/*', async (route: Route) => {
    const reqUrl = route.request().url();
    const u = new URL(reqUrl);

    if (u.origin === PROD_ORIGIN && !u.pathname.startsWith('/api/')) {
      const localUrl = `${localOrigin}${u.pathname}${u.search}`;
      try {
        const res = await route.fetch({ url: localUrl });
        const headers = { ...res.headers() };
        if ((headers['content-type'] || '').includes('text/html')) {
          headers['content-security-policy'] = PRODUCTION_CSP_HEADER;
        }
        await route.fulfill({ status: res.status(), headers, body: await res.body() });
        return;
      } catch {
        await route.abort().catch(() => {});
        return;
      }
    }

    if (u.origin === localOrigin) {
      await route.continue();
      return;
    }

    if (reqUrl === WEB3FORMS) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
      return;
    }

    if (u.hostname === 'www.googletagmanager.com' && (u.pathname === '/gtm.js' || u.pathname === '/gtag/js')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.__stubGoogleTagLoaded = (window.__stubGoogleTagLoaded || 0) + 1;',
      });
      return;
    }

    if (/google-analytics\.com|analytics\.google\.com/i.test(u.hostname)) {
      onGaRequest?.(reqUrl);
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    // Do NOT pre-abort advertising endpoints silently without recording —
    // any request reaching here proves CSP failed to block it at the browser layer.
    if (/pagead2\.googlesyndication\.com|googleadservices\.com|doubleclick\.net|www\.google\.com$/i.test(u.hostname)) {
      onAdRequestReachedNetwork?.(reqUrl);
      await route.abort();
      return;
    }

    await route.abort();
  });
}

async function installSpies(page: Page) {
  await page.addInitScript(() => {
    (window as any).__p3bCsp = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      (window as any).__p3bCsp.push({
        blockedURI: event.blockedURI,
        violatedDirective: event.violatedDirective,
        effectiveDirective: event.effectiveDirective,
      });
    });

    const capture = (entry: any) => {
      try {
        const normalized = entry && typeof entry.length === 'number' && !Array.isArray(entry) && typeof entry[0] === 'string'
          ? Array.from(entry)
          : JSON.parse(JSON.stringify(entry));
        const logs = JSON.parse(sessionStorage.getItem('zq_p3b_dl') || '[]');
        logs.push(normalized);
        sessionStorage.setItem('zq_p3b_dl', JSON.stringify(logs));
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

test('clearance loader calls gtag set with sanitized location and referrer before gtag js and config', async ({ page, baseURL }) => {
  await mountWithProductionCsp(page, baseURL);
  await installSpies(page);

  const res = await page.goto(`${PROD_ORIGIN}/property-clearance-adelaide/?${DIRTY_QUERY}`, {
    referer: 'https://mail.example.invalid/thread?token=ref_secret_tok&email=ref@example.invalid#part',
  });
  test.skip(res?.status() === 404, 'Requires clearance-enabled build.');

  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(250);

  const log: any[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zq_p3b_dl') || '[]'));
  const setIdx = log.findIndex((e) => Array.isArray(e) && e[0] === 'set');
  const jsIdx = log.findIndex((e) => Array.isArray(e) && e[0] === 'js');
  const cfgIdx = log.findIndex((e) => Array.isArray(e) && e[0] === 'config' && e[1] === 'G-887EXC1LVD');

  expect(setIdx).toBeGreaterThan(-1);
  expect(jsIdx).toBeGreaterThan(setIdx);
  expect(cfgIdx).toBeGreaterThan(jsIdx);

  const expectedLocation = `${PROD_ORIGIN}/property-clearance-adelaide/?utm_source=google&utm_campaign=adelaide_local`;
  expect(log[setIdx][1]).toEqual({
    page_location: expectedLocation,
    page_referrer: 'https://mail.example.invalid/thread',
  });
  expect(log[cfgIdx][2]).toMatchObject({
    page_location: expectedLocation,
    page_referrer: 'https://mail.example.invalid/thread',
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true,
  });

  const serialized = JSON.stringify(log);
  for (const marker of FORBIDDEN_MARKERS) {
    expect(serialized).not.toContain(marker);
  }
});

test('moving loader establishes sanitized page_location and page_referrer before gtm.js and zq_analytics_ready', async ({ page, baseURL }) => {
  await mountWithProductionCsp(page, baseURL);
  await installSpies(page);

  await page.goto(`${PROD_ORIGIN}/contact-us/?${DIRTY_QUERY}`, {
    referer: 'https://mail.example.invalid/inbox?token=ref_secret_tok&email=ref@example.invalid#part',
  });
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  await page.waitForTimeout(250);

  const log: any[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('zq_p3b_dl') || '[]'));
  const setIdx = log.findIndex((e) => Array.isArray(e) && e[0] === 'set');
  const gtmIdx = log.findIndex((e) => e?.event === 'gtm.js');
  const readyIdx = log.findIndex((e) => e?.event === 'zq_analytics_ready');

  expect(setIdx).toBeGreaterThan(-1);
  expect(gtmIdx).toBeGreaterThan(setIdx);
  expect(readyIdx).toBeGreaterThan(gtmIdx);
  expect(log[setIdx][1]).toEqual({
    page_location: `${PROD_ORIGIN}/contact-us/?utm_source=google&utm_campaign=adelaide_local`,
    page_referrer: 'https://mail.example.invalid/inbox',
  });

  const serialized = JSON.stringify(log);
  for (const marker of FORBIDDEN_MARKERS) {
    expect(serialized).not.toContain(marker);
  }
});

test('browser CSP blocks advertising fetch, sendBeacon, and image fallbacks while allowing GA4 and Web3Forms', async ({ page, baseURL }) => {
  const adNetworkRequests: string[] = [];
  const gaRequests: string[] = [];
  await mountWithProductionCsp(page, baseURL, {
    onAdRequestReachedNetwork: (url) => adNetworkRequests.push(url),
    onGaRequest: (url) => gaRequests.push(url),
  });
  await installSpies(page);

  await page.goto(`${PROD_ORIGIN}/contact-us/`);
  await showQuoteSteps(page);

  const probe = await page.evaluate(async () => {
    const adEndpoints = [
      'https://pagead2.googlesyndication.com/measurement/conversion?tid=G-887EXC1LVD&en=generate_lead',
      'https://www.googleadservices.com/pagead/conversion/123/',
      'https://ad.doubleclick.net/ddm/activity/',
      'https://stats.g.doubleclick.net/g/collect?v=2',
      'https://www.google.com/pagead/1p-conversion/123/',
    ];
    const fetchResults = await Promise.all(
      adEndpoints.map((url) => fetch(url).then(() => 'allowed').catch(() => 'blocked')),
    );
    const beaconCalls = adEndpoints.map((url) => {
      try {
        return navigator.sendBeacon(url, 'x');
      } catch {
        return false;
      }
    });
    const imgResults = await Promise.all(
      adEndpoints.map((url) => new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => resolve('allowed');
        img.onerror = () => resolve('blocked');
        img.src = url;
      })),
    );
    const gaFetchOk = await fetch('https://www.google-analytics.com/g/collect?v=2&tid=G-887EXC1LVD&en=page_view')
      .then((r) => r.status === 204)
      .catch(() => false);
    const web3formsOk = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: true }),
    }).then((r) => r.ok).catch(() => false);

    return { fetchResults, beaconCalls, imgResults, gaFetchOk, web3formsOk };
  });

  await page.waitForTimeout(300);
  const cspEvents: Array<{ blockedURI: string; effectiveDirective: string }> = await page.evaluate(() => (window as any).__p3bCsp || []);

  expect(probe.fetchResults).toEqual(['blocked', 'blocked', 'blocked', 'blocked', 'blocked']);
  expect(probe.imgResults).toEqual(['blocked', 'blocked', 'blocked', 'blocked', 'blocked']);
  expect(probe.gaFetchOk).toBe(true);
  expect(probe.web3formsOk).toBe(true);
  expect(gaRequests.length).toBeGreaterThanOrEqual(1);
  // Zero advertising requests reached the network handler across fetch, sendBeacon, and img.
  expect(adNetworkRequests).toEqual([]);
  const blockedHost = (uri: string) => {
    try {
      return new URL(uri).hostname;
    } catch {
      return '';
    }
  };
  expect(cspEvents.some((e) => e.effectiveDirective === 'connect-src' && blockedHost(e.blockedURI) === 'pagead2.googlesyndication.com')).toBe(true);
  expect(cspEvents.some((e) => e.effectiveDirective === 'img-src' && blockedHost(e.blockedURI) === 'pagead2.googlesyndication.com')).toBe(true);
});

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('representative pages render all images cleanly with zero unexpected CSP violations under hardened CSP', async ({ page, baseURL }) => {
  await mountWithProductionCsp(page, baseURL);
  await installSpies(page);

  const routes = [
    '/',
    '/contact-us/',
    '/about/',
    '/house-removals-adelaide/',
    '/office-removals-adelaide/',
    '/removalists-adelaide-prices/',
    '/removalists-salisbury/',
    '/property-clearance-adelaide/',
    '/house-clearance-prices-adelaide/',
    '/get-clearance-quote/',
    '/clearance-guides/how-house-clearance-works-adelaide/',
  ];

  const jsErrors: string[] = [];
  page.on('pageerror', (err) => jsErrors.push(err.message));

  for (const route of routes) {
    const res = await page.goto(`${PROD_ORIGIN}${route}`, { waitUntil: 'load' });
    if (res?.status() === 404 && (route.includes('clearance'))) continue;
    expect(res?.status(), route).toBe(200);

    // Open collapsed details galleries, scroll every visible image into view, and await load.
    await page.evaluate(async () => {
      document.querySelectorAll('details').forEach((d) => { d.open = true; });
      const imgs = Array.from(document.images).filter((img) => {
        const style = getComputedStyle(img);
        return style.display !== 'none' && style.visibility !== 'hidden' && img.getClientRects().length > 0;
      });
      for (const img of imgs) {
        img.scrollIntoView({ behavior: 'instant', block: 'center' });
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            const timer = setTimeout(done, 4000);
            img.addEventListener('load', () => { clearTimeout(timer); done(); }, { once: true });
            img.addEventListener('error', () => { clearTimeout(timer); done(); }, { once: true });
          });
        }
      }
      window.scrollTo(0, 0);
    });

    const audit = await page.evaluate(() => {
      const brokenImgs = Array.from(document.images)
        .filter((img) => {
          const style = getComputedStyle(img);
          if (style.display === 'none' || style.visibility === 'hidden' || img.getClientRects().length === 0) return false;
          return !img.complete || img.naturalWidth === 0;
        })
        .map((img) => img.getAttribute('src'));
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      const csp = ((window as any).__p3bCsp || []).filter(
        (e: { blockedURI: string }) => !/pagead2|googleadservices|doubleclick/.test(e.blockedURI || ''),
      );
      return { brokenImgs, overflow, unexpectedCsp: csp };
    });

    expect(audit.brokenImgs, `${route} broken images`).toEqual([]);
    expect(audit.overflow, `${route} horizontal overflow`).toBe(false);
    expect(audit.unexpectedCsp, `${route} unexpected CSP violations`).toEqual([]);
  }
  expect(jsErrors).toEqual([]);
});
