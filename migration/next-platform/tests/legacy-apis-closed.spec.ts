import { expect, test } from '@playwright/test';

const legacyApis = [
  '/api/quote/',
  '/api/ai-lead/',
  '/api/clearance-enquiry/',
  '/api/clearance-lookup/',
  '/api/clearance-outbox/',
];

test('legacy API routes do not activate in the local candidate', async ({ baseURL, request }) => {
  if (!baseURL || new URL(baseURL).hostname !== '127.0.0.1') throw new Error('A loopback fixture is required.');

  for (const path of legacyApis) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(response.headers()['cache-control'], path).toBe('no-store');
    expect(response.headers()['x-robots-tag'], path).toBe('noindex, nofollow');
  }
});
