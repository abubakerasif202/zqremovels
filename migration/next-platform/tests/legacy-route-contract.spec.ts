import { expect, test } from '@playwright/test';

const query = '?source=legacy&source=fixture';

test('all seven patterned redirects preserve repeated query values on loopback', async ({ request, baseURL }) => {
  expect(new URL(baseURL ?? '').hostname).toBe('127.0.0.1');
  const cases = [
    ['/adelaide-moving-guides/phase16-fixture.html', '/adelaide-moving-guides/phase16-fixture/'],
    ['/adelaide-to-phase16-fixture.html', '/adelaide-to-phase16-fixture/'],
    ['/removalists-phase16-fixture.html', '/removalists-phase16-fixture/'],
    ['/phase16-cheap-move-fixture', '/cheap-removalists-adelaide/'],
    ['/phase16-budget-movers-fixture', '/cheap-removalists-adelaide/'],
    ['/phase16-discount-removals-fixture', '/cheap-removalists-adelaide/'],
    ['/about/phase16-fixture/index.html', '/about/phase16-fixture/'],
    ['/index.html', '/'],
  ] as const;
  for (const [source, target] of cases) {
    const response = await request.get(source + query, { maxRedirects: 0 });
    expect(response.status(), source).toBe(308);
    expect(response.headers().location, source).toBe(target + query);
  }
});

test('synthetic Host headers exercise the three aliases and two XML rewrites without external requests', async ({ request, baseURL }) => {
  expect(new URL(baseURL ?? '').hostname).toBe('127.0.0.1');
  for (const host of ['zqremovals.au', 'www.zqremovals.au', 'www.zqremovalsadelaide.com.au']) {
    const result = await request.get('/contact-us/' + query, { headers: { Host: host }, maxRedirects: 0 });
    expect(result.status(), host).toBe(308);
    expect(result.headers().location, host).toBe('https://zqremovalsadelaide.com.au/contact-us/' + query);
  }
  for (const host of ['zqremovals.au', 'www.zqremovals.au']) {
    for (const method of ['GET', 'HEAD']) {
      const result = await request.fetch('/legacy-sitemap.xml', { headers: { Host: host }, method, maxRedirects: 0 });
      expect(result.status(), host).toBe(200);
      expect(result.headers()['content-type']).toContain('application/xml');
      expect(result.headers()['x-robots-tag']).toContain('noindex');
      if (method === 'GET') expect(await result.text()).toContain('<loc>https://zqremovals.au/');
      else expect(await result.text()).toBe('');
    }
  }
  for (const path of ['/legacy-sitemap.xml', '/api/legacy-sitemap/']) {
    const denied = await request.get(path, { maxRedirects: 0 });
    expect(denied.status(), path).toBe(404);
  }
});
