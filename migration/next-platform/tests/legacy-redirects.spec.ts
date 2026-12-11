import { expect, test } from '@playwright/test';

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
