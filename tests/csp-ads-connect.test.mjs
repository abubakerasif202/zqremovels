import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORBIDDEN_AD_ORIGINS,
  PRODUCTION_CSP_HEADER,
  REQUIRED_ANALYTICS_ORIGINS,
  REQUIRED_IMAGE_ORIGINS,
  REQUIRED_MAPS_ORIGINS,
} from '../site-src/data/csp-policy.mjs';

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));

function parseDirectives(policy) {
  const map = new Map();
  for (const part of policy.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...values] = trimmed.split(/\s+/);
    map.set(name.toLowerCase(), new Set(values));
  }
  return map;
}

test('all vercel.json CSP header blocks match centralized PRODUCTION_CSP_HEADER identically', () => {
  const cspRules = config.headers
    .map((rule) => ({
      source: rule.source,
      policy: rule.headers.find((header) => header.key === 'Content-Security-Policy')?.value || null,
    }))
    .filter((entry) => entry.policy !== null);

  assert.ok(cspRules.length >= 3, 'expected CSP headers on /, /:path*/, and /:path*');
  for (const { source, policy } of cspRules) {
    assert.equal(policy, PRODUCTION_CSP_HEADER, `${source} CSP drifted from centralized csp-policy.mjs`);
  }
});

test('production CSP blocks Google advertising endpoints across connect-src, script-src, and img-src', () => {
  const directives = parseDirectives(PRODUCTION_CSP_HEADER);
  const connect = directives.get('connect-src') || new Set();
  const script = directives.get('script-src') || new Set();
  const img = directives.get('img-src') || new Set();

  for (const adOrigin of FORBIDDEN_AD_ORIGINS) {
    assert.equal(connect.has(adOrigin), false, `connect-src must exclude ${adOrigin}`);
    assert.equal(script.has(adOrigin), false, `script-src must exclude ${adOrigin}`);
    assert.equal(img.has(adOrigin), false, `img-src must exclude ${adOrigin}`);
  }

  // Prevent advertising conversion fallback via www.google.com in connect-src or img-src.
  assert.equal(connect.has('https://www.google.com'), false, 'connect-src must exclude https://www.google.com');
  assert.equal(img.has('https://www.google.com'), false, 'img-src must exclude https://www.google.com');
  // Prevent blanket image-pixel fallback.
  assert.equal(img.has('https:'), false, 'img-src must not permit blanket https:');
  assert.equal(img.has('*'), false, 'img-src must not permit wildcard *');
  assert.equal(script.has("'unsafe-eval'"), false, 'CSP must never allow unsafe-eval');
});

test('production CSP retains required GA4, GTM, Web3Forms, Google Maps, and explicit image origins', () => {
  const directives = parseDirectives(PRODUCTION_CSP_HEADER);
  const connect = directives.get('connect-src') || new Set();
  const script = directives.get('script-src') || new Set();
  const img = directives.get('img-src') || new Set();
  const formAction = directives.get('form-action') || new Set();

  for (const origin of REQUIRED_ANALYTICS_ORIGINS) {
    assert.ok(connect.has(origin), `connect-src must include ${origin}`);
    assert.ok(img.has(origin), `img-src must include ${origin}`);
  }
  assert.ok(connect.has('https://api.web3forms.com'));
  assert.ok(formAction.has('https://api.web3forms.com'));
  assert.equal(formAction.has('https://formsubmit.co'), false, 'stale formsubmit.co removed');

  for (const origin of REQUIRED_MAPS_ORIGINS) {
    assert.ok(script.has(origin), `script-src must include ${origin}`);
    assert.ok(connect.has(origin), `connect-src must include ${origin}`);
    assert.ok(img.has(origin), `img-src must include ${origin}`);
  }
  for (const origin of REQUIRED_IMAGE_ORIGINS) {
    assert.ok(img.has(origin), `img-src must include ${origin}`);
  }
});
