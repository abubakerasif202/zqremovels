import { expect, test } from '@playwright/test';
import { legacyRedirectProjection } from '../lib/legacy-redirects.mjs';

test('ordinary legacy paths redirect directly to safe local targets', async ({ request }) => {
  const cases = [
    ['/contact', '/contact-us/', 308],
    ['/privacy-policy.html', '/privacy-policy/', 308],
    ['/guides/how-much-do-removalists-cost-adelaide/index.html', '/adelaide-moving-guides/removalists-cost-adelaide/', 301],
    ['/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/index.html', '/adelaide-moving-guides/how-much-do-removalists-cost-adelaide/', 308],
    ['/packing-services-queens-park/index.html', '/packing-services-queens-park/', 308],
  ] as const;
  const query = '?source=legacy&source=fixture';
  for (const [source, destination, status] of cases) {
    for (const method of ['GET', 'HEAD']) {
      const response = await request.fetch(source + query, { method, maxRedirects: 0 });
      expect(response.status(), source).toBe(status);
      expect(response.headers().location, source).toBe(destination + query);
    }
  }
  const canonical = await request.get('/contact-us/', { maxRedirects: 0 });
  expect(canonical.headers().location).toBeUndefined();
});

test('the local server returns the intended first hop for each mapped legacy rule', async ({ request, baseURL }) => {
  const base = new URL(baseURL ?? '');
  expect(base.protocol).toBe('http:');
  expect(base.hostname).toBe('127.0.0.1');
  const mapped = legacyRedirectProjection.accepted;
  expect(mapped).toHaveLength(373);
  const failures: string[] = [];
  const query = '?fixture=first&fixture=second';
  for (let offset = 0; offset < mapped.length; offset += 8) {
    await Promise.all(mapped.slice(offset, offset + 8).map(async ({ source, destination, statusCode }) => {
      const response = await request.get(source + query, { maxRedirects: 0 });
      try {
        const actualLocation = response.headers().location;
        if (response.status() !== statusCode || actualLocation !== destination + query) {
          failures.push(source + ': ' + response.status() + ' ' + String(actualLocation));
        }
      } finally {
        await response.dispose();
      }
    }));
  }
  expect(failures.sort()).toEqual([]);
});
