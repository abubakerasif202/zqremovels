import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from 'next/constants';
import { localCompleteRedirects, localLegacySitemapRewrites } from './lib/legacy-route-contract.mjs';
import { resolveIndexingMode } from './lib/indexing-mode.mjs';

const indexingFixture = resolveIndexingMode(process.env) === 'local-indexing-fixture';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const config: NextConfig = {
  ...(indexingFixture ? {
    distDir: '.next-indexing-fixture',
    typescript: { tsconfigPath: 'tsconfig.indexing-local.json' },
  } : {}),
  env: {
    ZQ_RENDER_INTENDED_INDEXING: indexingFixture ? '1' : '0',
    // Provider-capable legacy handlers are not bundled into local or Preview output.
    ZQ_BUNDLE_LEGACY_APIS: '0',
  },
  trailingSlash: true,
  // Legacy aliases must run before canonical slash normalisation.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      ...localCompleteRedirects(),
      // Keep the normal Next rules after the business-specific aliases.
      {
        source: '/:file((?!\\.well-known(?:/.*)?)(?:[^/]+/)*[^/]+\\.\\w+)/',
        destination: '/:file',
        permanent: true,
        missing: [{ type: 'header', key: 'x-nextjs-data' }],
      },
      {
        source: '/:notfile((?!\\.well-known(?:/.*)?)(?:[^/]+/)*[^/\\.]+$)',
        destination: '/:notfile/',
        permanent: true,
      },
    ];
  },
  async rewrites() { return localLegacySitemapRewrites(); },
  poweredByHeader: false,
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        ...(indexingFixture ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        {
          key: 'Content-Security-Policy',
          value: [
            "default-src 'self'", "base-uri 'self'", "frame-ancestors 'none'", "object-src 'none'",
            "form-action 'self'", "img-src 'self' data:", "style-src 'self' 'unsafe-inline'",
            process.env.NODE_ENV === 'development'
              ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
              : "script-src 'self' 'unsafe-inline'",
          ].join('; '),
        },
      ],
    }, ...(indexingFixture ? [
      {
        source: '/:utility(privacy-policy|terms-and-conditions|book-consultation|thank-you|get-clearance-quote)/',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      ...['api', 'admin', 'customer', 'portal', 'book', 'booking'].map((segment) => ({
        source: '/' + segment + '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ] : []), {
      source: '/:quote(get-clearance-quote|contact-us|book)/',
      // Native same-origin POST needs its real Origin; still send no cross-origin referrer.
      headers: [{ key: 'Referrer-Policy', value: 'same-origin' }],
    }];
  },
};

export default function configure(phase: string): NextConfig {
  if (indexingFixture && phase !== PHASE_PRODUCTION_BUILD) {
    const expected = ['start', '--hostname', '127.0.0.1', '--port', '4620'];
    const argv = process.argv.slice(2);
    if (phase !== PHASE_PRODUCTION_SERVER || argv.length !== expected.length
      || argv.some((arg, index) => arg !== expected[index])) {
      throw new Error('Run the indexing fixture only with its dedicated loopback test server.');
    }
  }
  return config;
}
