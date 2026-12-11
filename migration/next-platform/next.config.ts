import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

if (process.env.VERCEL) throw new Error('The Phase 16 foundation is local-only and not a deployment candidate.');

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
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
    }];
  },
};

export default config;
