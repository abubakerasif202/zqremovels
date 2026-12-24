import { randomUUID } from 'node:crypto';

export function playwrightServer(cwd: string, {
  defaultPort = 3000,
  https = false,
  clearanceReview = false,
}: { defaultPort?: number; https?: boolean; clearanceReview?: boolean } = {}) {
  const value = process.env.PLAYWRIGHT_PORT ?? String(defaultPort);
  const port = Number(value);
  if (!/^[0-9]+$/.test(value) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PLAYWRIGHT_PORT must be an integer from 1 to 65535.');
  }

  const origin = `${https ? 'https' : 'http'}://127.0.0.1:${port}`;
  const token = randomUUID();
  // Wait for this process to bind its port. A listening server owned by another
  // worktree cannot produce this token and the new child will fail to bind.
  const command = [
    'node tests/helpers/isolated-playwright-server.mjs',
    ...(https ? ['--https'] : []),
    ...(clearanceReview ? ['--clearance-review'] : []),
  ].join(' ');
  return {
    origin,
    webServer: {
      command,
      cwd,
      env: { PORT: String(port), ZQ_PLAYWRIGHT_READY_TOKEN: token },
      wait: { stdout: new RegExp(`ZQ_PLAYWRIGHT_READY:${token}`) },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  };
}

export function externalRequests(baseURL: string | undefined) {
  if (!baseURL) throw new Error('The Playwright server origin is required.');
  const origin = new URL(baseURL).origin;
  return (url: URL) => /^(http|https):$/.test(url.protocol) && url.origin !== origin;
}

// Routes production HTTPS origin requests to the local Playwright server so
// verified_v3 hostname/protocol checks pass authentically in automated tests
// without sending any traffic to production Google endpoints.
export async function mountProductionOrigin(
  page: import('@playwright/test').Page,
  baseURL: string | undefined,
  {
    onExternalRequest,
    externalHandler,
  }: {
    onExternalRequest?: (url: string, request: import('@playwright/test').Request) => void;
    externalHandler?: (route: import('@playwright/test').Route, url: URL) => Promise<void> | void;
  } = {},
) {
  if (!baseURL) throw new Error('The Playwright server origin is required.');
  const localOrigin = new URL(baseURL).origin;
  const prodOrigin = 'https://zqremovalsadelaide.com.au';

  await page.route(
    (url) => /^(http|https):$/.test(url.protocol) && url.origin !== localOrigin,
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === prodOrigin && !url.pathname.startsWith('/api/')) {
        const localUrl = `${localOrigin}${url.pathname}${url.search}`;
        try {
          const response = await route.fetch({ url: localUrl });
          await route.fulfill({ response });
          return;
        } catch {
          await route.abort().catch(() => {});
          return;
        }
      }
      onExternalRequest?.(request.url(), request);
      if (externalHandler) {
        await externalHandler(route, url);
        return;
      }
      await route.abort();
    },
  );
}
