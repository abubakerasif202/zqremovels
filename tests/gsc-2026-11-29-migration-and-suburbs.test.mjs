import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Requires a completed `npm run build` (site-dist).
const HOST = 'https://zqremovalsadelaide.com.au';
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const isOldHost = (rule) => rule.has?.some((item) => item.type === 'host' && /zqremovals\.au$/.test(item.value));

// GSC 2026-05-26..11-25: 198 of 329 historical zqremovals.au URLs reach their final page in
// two hops, because a Vercel domain-level 301 sends them to the same path on the new host
// before vercel.json runs. Once that domain redirect is removed, these rules must resolve
// every legacy path in one hop. This guards that design.
test('legacy path rules precede the old-host catch-alls and point at absolute canonical URLs', () => {
  const firstCatchAll = vercel.redirects.findIndex(isOldHost);
  assert.ok(firstCatchAll > 0, 'old-host catch-alls must exist');
  const pathRules = vercel.redirects.filter((rule) => !rule.has);
  for (const rule of pathRules) {
    assert.ok(vercel.redirects.indexOf(rule) < firstCatchAll, `${rule.source} must come before the host catch-alls`);
    assert.ok(rule.destination.startsWith(`${HOST}/`), `${rule.source} must redirect to the canonical host`);
    assert.ok(rule.permanent === true || rule.statusCode === 301, `${rule.source} must be permanent`);
  }
});

// GSC: /removalists-unley/ ranks ~26 for "unley park" queries and /removalists-unley-park/
// ranks ~24 for "hyde park removalist", while each suburb's own page ranks ~8-10.
// The nearby cards should name the suburb page they point to.
test('Hyde Park and Unley Park nearby cards name the suburb they link to', () => {
  const cases = [
    ['removalists-hyde-park', '/removalists-unley-park/', 'View Unley Park removalists'],
    ['removalists-unley-park', '/removalists-hyde-park/', 'View Hyde Park removalists'],
  ];
  for (const [page, href, label] of cases) {
    const html = readFileSync(`site-dist/${page}/index.html`, 'utf8');
    const anchors = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
      .filter(([, h]) => h === href || h === `${HOST}${href}`)
      .map(([, , text]) => text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    assert.ok(anchors.some((text) => text.includes(label)), `${page} should link to ${href} with "${label}"; got ${JSON.stringify(anchors)}`);
    assert.doesNotMatch(html, /View (Unley Park|Hyde Park) moving information/, `${page} keeps the generic label`);
  }
});
