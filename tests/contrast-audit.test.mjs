import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditGeneratedContrast } from '../scripts/contrast-audit.mjs';

const root = process.cwd();
const distDir = path.join(root, 'site-dist');
const css = readFileSync(path.join(root, 'premium-site.css'), 'utf8');

function hexToRgb(hex) {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized;
  return [
    Number.parseInt(full.slice(0, 2), 16) / 255,
    Number.parseInt(full.slice(2, 4), 16) / 255,
    Number.parseInt(full.slice(4, 6), 16) / 255,
  ];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((channel) => (
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground, background) {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

// Resolve root declarations in source order, including aliases, rather than silently
// falling back to an obsolete hex value when a later declaration uses var().
const rootDeclarations = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|})\s*(?::root)(?:\s*,\s*body\.page-contact)?\s*\{([^}]+)}/g)]
  .map((match) => match[1]).join('\n');

function lastTokenValue(name, declarations = rootDeclarations, seen = new Set()) {
  assert.ok(!seen.has(name), `${name} contains a token cycle`);
  const matches = [...declarations.matchAll(new RegExp(`${name}:\\s*([^;]+);`, 'g'))];
  assert.ok(matches.length > 0, `${name} token is missing`);
  const value = matches.at(-1)[1].trim();
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (alias) return lastTokenValue(alias[1], declarations, new Set([...seen, name]));
  assert.match(value, /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, `${name} must resolve to a colour`);
  return value;
}

function assertContrast(foreground, background, minimum, label) {
  assert.ok(
    contrastRatio(foreground, background) >= minimum,
    `${label} contrast ${contrastRatio(foreground, background).toFixed(2)} is below ${minimum}`,
  );
}

function readDist(route) {
  return readFileSync(path.join(distDir, route === '/' ? 'index.html' : route.replace(/^\//, ''), route === '/' ? '' : 'index.html'), 'utf8');
}

test('shared light-surface contrast contracts use dark readable foregrounds', () => {
  assert.match(css, /--color-surface-strong:\s*#102b43/i);
  for (const [foreground, background] of [
    ['--text-on-dark', '--surface-dark'],
    ['--heading-on-dark', '--surface-dark'],
    ['--text-on-dark', '--surface-dark-elevated'],
    ['--text-on-light', '--surface-light'],
    ['--heading-on-light', '--surface-light'],
    ['--text-muted-on-light', '--surface-light-muted'],
  ]) {
    assertContrast(lastTokenValue(foreground), lastTokenValue(background), 4.5, `${foreground} on ${background}`);
  }
  assert.notEqual(lastTokenValue('--text-on-light'), lastTokenValue('--text-on-dark'));
  assert.notEqual(lastTokenValue('--bg-light'), lastTokenValue('--bg-dark'));
  assertContrast('#fffdf8', '#071525', 4.5, 'dark surface body text');
  assertContrast('#e4ded2', '#102b43', 4.5, 'dark elevated muted text');
  assertContrast('#102b43', '#fffdf8', 4.5, 'light surface body text');
  assertContrast('#3f534c', '#f3efe6', 4.5, 'light muted body text');
  assertContrast('#102b43', '#ff8a3d', 4.5, 'orange CTA text');
  assert.match(css, /--input-bg:\s*#fffdf8/i);
  assert.match(css, /--input-text:\s*#102b43/i);
  assert.match(css, /\.lead-machine-cta\s*\{[^}]*background:\s*#f3efe6;[^}]*color:\s*#102b43;/s);
  assert.match(css, /\.lead-machine-cta-shell h2,\s*\n\.lead-machine-cta-shell p\s*\{\s*color:\s*#102b43;\s*\}/s);
  assert.match(css, /\.lead-machine-cta-shell p\s*\{\s*color:\s*#3f534c;\s*\}/s);
  assert.match(css, /\.lead-machine-cta-shell \.eyebrow\s*\{\s*color:\s*#0b5d50;\s*\}/s);
  assert.match(css, /\.button-primary\s*\{\s*color:\s*#fffdf8\s*!important;\s*\}/s);
  assert.match(css, /\.route-card small\s*\{\s*color:\s*var\(--link-on-dark\);/s);
  assert.match(css, /\.proof-label,\s*\n\.button-link,[^}]*color:\s*#7a4b0c;/s);
  assert.doesNotMatch(css, /\.button-primary,\s*\n\.button-cta\s*\{\s*color:\s*#102b43\s*!important;/s);
});

test('dark-surface interaction states keep readable accent text', () => {
  assert.match(css, /\.zqh \.zqh-dark \.zqh-eyebrow\s*\{\s*color:\s*var\(--zqh-orange-hover\);/s);
  assert.match(
    css,
    /main a:not\([^)]*\):hover,\s*\nmain a:not\([^)]*\):focus-visible\s*\{[\s\S]*color:\s*var\(--zq-gold-light\);/s,
  );
  assert.match(css, /\.sticky-mobile-cta \.button-secondary\s*\{[\s\S]*color:\s*#071525;/s);
});

test('generated urgency banner keeps dark copy on its light premium surface', () => {
  const servicePage = readDist('/house-removals-adelaide/');
  assert.match(servicePage, /data-lead-machine-cta="v7"/);
  assert.match(servicePage, /Check access, timing and moving costs\./);
  assert.match(servicePage, /<section class="section lead-machine-cta"/);
  assert.doesNotMatch(servicePage, /lead-machine-cta[^]*?style="[^"]*color:\s*(?:white|#fff)/i);
});

test('all generated HTML avoids obvious light-surface contrast anti-patterns', () => {
  assert.deepEqual(auditGeneratedContrast(distDir), []);
});

test('priority routes preserve canonical, indexability, and sitemap inclusion', () => {
  const routes = [
    '/', '/removalists-adelaide/', '/removalists-marion/', '/removalists-hyde-park/',
    '/removalists-malvern/', '/removalists-unley/', '/removalists-unley-park/',
    '/removalists-medindie/', '/removalists-elizabeth/', '/adelaide-to-sydney-removalists/',
    '/adelaide-to-brisbane-removals/', '/adelaide-to-melbourne-removalists/',
    '/furniture-removalists-adelaide/', '/packing-services-adelaide/', '/about/',
    '/adelaide-moving-guides/', '/contact-us/'
  ];
  const sitemap = ['sitemap-pages.xml', 'sitemap-services.xml', 'sitemap-suburbs.xml', 'sitemap-guides.xml']
    .map((file) => readFileSync(path.join(distDir, file), 'utf8')).join('\n');

  for (const route of routes) {
    const html = readDist(route);
    const canonical = `https://zqremovalsadelaide.com.au${route}`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`), `${route} canonical mismatch`);
    assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/i, `${route} must remain indexable`);
    assert.match(sitemap, new RegExp(canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${route} missing from sitemap`);
  }
});

// These pairs protect actual control boundaries and feedback on both surfaces.
test('control, focus and feedback tokens meet their surface contrast requirements', () => {
  for (const [foreground, background, minimum, label] of [
    [lastTokenValue('--input-border'), '#fffdf8', 3, 'input boundary'],
    ['#697e8b', '#ffffff', 3, 'contact input boundary'],
    [lastTokenValue('--button-secondary-text'), lastTokenValue('--button-secondary-bg'), 4.5, 'secondary button default'],
    [lastTokenValue('--button-secondary-text'), lastTokenValue('--button-secondary-hover-bg'), 4.5, 'secondary button hover'],
    [lastTokenValue('--focus-on-light'), '#fffdf8', 3, 'light focus ring'],
    [lastTokenValue('--focus-on-dark'), '#102b43', 3, 'dark focus ring'],
    ['#476500', '#ffffff', 4.5, 'lime theme light caption'],
    [lastTokenValue('--feedback-error-on-light'), '#fffdf8', 4.5, 'light error feedback'],
    [lastTokenValue('--feedback-error-on-dark'), '#102b43', 4.5, 'dark error feedback'],
    [lastTokenValue('--feedback-success-on-light'), '#fffdf8', 4.5, 'light success feedback'],
    [lastTokenValue('--feedback-success-on-dark'), '#102b43', 4.5, 'dark success feedback'],
  ]) assertContrast(foreground, background, minimum, label);
  assert.match(css, /\.hero-shell \.button-secondary\s*\{[^}]*color: var\(--button-secondary-text\);[^}]*background: var\(--button-secondary-bg\);/s);
  assert.match(css, /\.footer-shell a:not\(\.button, \.btn\)\s*\{\s*color:\s*#f7d890/);
  assert.match(css, /background: var\(--button-primary-hover-bg\);/);
  assert.doesNotMatch(css, /background: linear-gradient\(135deg, var\(--button-primary-(?:hover-)?bg\)/);
});

// White estimator cards can sit inside dark sections; their text must not inherit the dark-section light colours.
test('estimator cards keep dark text on their white surface inside dark sections', () => {
  assert.match(css, /\.estimator-card\.estimator-card :is\(h1,h2,h3,h4,strong,summary\)\s*\{\s*color: #102b43;/);
  assert.match(css, /\.estimator-card\.estimator-card :is\(p,li,dd,small,span,figcaption,\.field-note\)\s*\{\s*color: #20374b;/);
  assertContrast('#102b43', '#ffffff', 4.5, 'estimator card heading');
  assertContrast('#20374b', '#ffffff', 4.5, 'estimator card body');
});

// Homepage (Stitch-aligned) palette: the pairs the .zqh system relies on.
test('homepage palette pairs meet contrast requirements', () => {
  const homepageTokens = [
    rootDeclarations,
    ...[...css.matchAll(/^\s*(?:body\.page-home\s+)?\.zqh\s*\{([^}]+)}/gm)].map(match => match[1]),
  ].join('\n');
  const token = (name) => lastTokenValue(name, homepageTokens);
  for (const [foreground, background, minimum, label] of [
    [token('--zqh-ink'), token('--zqh-bg'), 4.5, 'body on page background'],
    [token('--zqh-muted'), token('--zqh-white'), 4.5, 'muted on white'],
    [token('--zqh-heading'), token('--zqh-orange'), 4.5, 'navy on orange button'],
    [token('--zqh-heading'), token('--zqh-orange-hover'), 4.5, 'navy on orange hover'],
    [token('--zqh-orange-text'), token('--zqh-white'), 4.5, 'dark-orange text on white'],
    [token('--zqh-orange-hover'), token('--zqh-heading'), 4.5, 'orange accent on midnight navy'],
    [token('--zqh-line-strong'), token('--zqh-white'), 3, 'input boundary on white'],
  ]) assertContrast(foreground, background, minimum, label);
  assert.match(css, /--zqh-orange:\s*#ff8a3d/);
  assert.match(css, /--zqh-navy:\s*#0b1e32/);
});

test('clearance palette aliases keep text and actions readable on shared surfaces', () => {
  const clearanceTokens = css.match(/body\.page-clearance \.zqh\s*\{([^}]+)}/)?.[1];
  assert.ok(clearanceTokens, 'clearance palette is declared');
  const token = (name) => lastTokenValue(name, rootDeclarations + clearanceTokens);
  assertContrast(token('--zqh-ink'), token('--zqh-bg'), 4.5, 'clearance body text');
  assertContrast(token('--zqh-muted'), token('--zqh-bg'), 4.5, 'clearance muted text');
  assertContrast(token('--zqh-orange'), token('--zqh-navy'), 4.5, 'clearance hero accent');
});
