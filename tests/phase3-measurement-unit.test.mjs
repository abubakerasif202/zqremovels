import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORBIDDEN_GTM_IDS,
  LEGACY_GA4_MEASUREMENT_ID,
  LEGACY_GTM_CONTAINER_ID,
  PRODUCTION_HOSTNAME,
  VERIFIED_GA4_MEASUREMENT_ID,
  VERIFIED_GTM_CONTAINER_ID,
  classifyPageTemplate,
  containsSensitiveData,
  isClearancePathname,
  isRuntimeMeasurementEligible,
  normalizeCtaLocation,
  resolveMeasurementMode,
  resolvePageMeasurementConfig,
  resolveSafeDocumentLocation,
  sanitizeMeasurementReferrer,
  sanitizeMeasurementUrl,
} from '../site-src/data/measurement-config.mjs';
import { clearanceReleasePages } from '../site-src/data/clearance-pages.mjs';

test('resolveMeasurementMode supports all four modes and protects live production by default', () => {
  assert.equal(resolveMeasurementMode({}), 'verified_v3');
  assert.equal(resolveMeasurementMode({ VERCEL: '1', VERCEL_ENV: 'preview' }), 'verified_v3');
  assert.equal(resolveMeasurementMode({ VERCEL: '1', VERCEL_ENV: 'production' }), 'legacy');
  assert.equal(resolveMeasurementMode({ VERCEL: '1', VERCEL_ENV: 'production', ZQ_MEASUREMENT_MODE: 'verified_v3' }), 'verified_v3');
  assert.equal(resolveMeasurementMode({ ZQ_MEASUREMENT_MODE: 'legacy' }), 'legacy');
  assert.equal(resolveMeasurementMode({ ZQ_MEASUREMENT_MODE: 'isolated_test' }), 'isolated_test');
  assert.equal(resolveMeasurementMode({ ZQ_MEASUREMENT_MODE: 'disabled' }), 'disabled');
  assert.equal(resolveMeasurementMode({ ZQ_MEASUREMENT_MODE: 'unexpected-mode' }), 'disabled');
});

test('explicit template classification covers every clearance release route without URL substring matching', () => {
  for (const page of clearanceReleasePages(true)) {
    const cls = classifyPageTemplate(page);
    assert.equal(cls.pageType, 'clearance', `expected clearance for ${page.output}`);
    assert.equal(cls.serviceCategory, 'property_clearance', page.output);
    assert.equal(isClearancePathname(`/${page.output.replace(/index\.html$/, '')}`), true, page.output);
  }

  // URL substring containing "clearance" on a standard moving page must NOT be misclassified.
  const movingLike = classifyPageTemplate({ output: 'adelaide-moving-guides/clearance-sale-moving-tips/index.html', layout: 'standard' });
  assert.equal(movingLike.pageType, 'moving');
  assert.equal(movingLike.serviceCategory, 'removals');
  assert.equal(isClearancePathname('/adelaide-moving-guides/clearance-sale-moving-tips/'), false);

  // Unknown clearance template fails closed.
  const unknownClearance = classifyPageTemplate({ output: 'unregistered-clearance-page/index.html', layout: 'clearance' });
  assert.equal(unknownClearance.pageType, 'unknown');
  assert.equal(resolvePageMeasurementConfig({ output: 'unregistered-clearance-page/index.html', layout: 'clearance' }, {}).mode, 'disabled');

  // Redirects and 404 fail closed.
  assert.equal(classifyPageTemplate({ output: 'old.html', layout: 'redirect' }).pageType, 'unknown');
  assert.equal(classifyPageTemplate({ output: '404.html', layout: 'standard' }).pageType, 'unknown');
});

test('verified_v3 enforces strict single-destination separation and production HTTPS hostname', () => {
  const moving = resolvePageMeasurementConfig({ output: 'index.html', layout: 'standard' }, { ZQ_MEASUREMENT_MODE: 'verified_v3' });
  assert.equal(moving.gtmId, VERIFIED_GTM_CONTAINER_ID);
  assert.equal(moving.gaMeasurementId, null);
  assert.equal(moving.metaPixelId, null);
  assert.equal(isRuntimeMeasurementEligible(moving, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), true);
  assert.equal(isRuntimeMeasurementEligible(moving, { protocol: 'http:', hostname: PRODUCTION_HOSTNAME }), false);
  assert.equal(isRuntimeMeasurementEligible(moving, { protocol: 'https:', hostname: 'www.zqremovalsadelaide.com.au' }), false);
  assert.equal(isRuntimeMeasurementEligible(moving, { protocol: 'https:', hostname: 'zq-preview.vercel.app' }), false);
  assert.equal(isRuntimeMeasurementEligible(moving, { protocol: 'http:', hostname: '127.0.0.1' }), false);

  const clearance = resolvePageMeasurementConfig({ output: 'property-clearance-adelaide/index.html', layout: 'clearance' }, { ZQ_MEASUREMENT_MODE: 'verified_v3' });
  assert.equal(clearance.gtmId, null);
  assert.equal(clearance.gaMeasurementId, VERIFIED_GA4_MEASUREMENT_ID);
  assert.equal(clearance.metaPixelId, null);
  assert.equal(isRuntimeMeasurementEligible(clearance, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), true);
  assert.equal(isRuntimeMeasurementEligible(clearance, { protocol: 'https:', hostname: 'zq-preview.vercel.app' }), false);

  // Reject mixed legacy/forbidden/dual destinations.
  assert.equal(isRuntimeMeasurementEligible({ ...moving, gtmId: 'GTM-M63JKBG7' }, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
  assert.equal(FORBIDDEN_GTM_IDS.has('GTM-M63JKBG7'), true);
  assert.equal(isRuntimeMeasurementEligible({ ...moving, gaMeasurementId: VERIFIED_GA4_MEASUREMENT_ID }, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
  assert.equal(isRuntimeMeasurementEligible({ ...clearance, gtmId: VERIFIED_GTM_CONTAINER_ID }, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
  assert.equal(isRuntimeMeasurementEligible({ ...clearance, gaMeasurementId: LEGACY_GA4_MEASUREMENT_ID }, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
  assert.equal(isRuntimeMeasurementEligible({ ...moving, gtmId: LEGACY_GTM_CONTAINER_ID }, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
});

test('isolated_test blocks all production and forbidden IDs and production hostname', () => {
  for (const badEnv of [
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GTM_ID: VERIFIED_GTM_CONTAINER_ID },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GTM_ID: LEGACY_GTM_CONTAINER_ID },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GTM_ID: 'GTM-M63JKBG7' },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GA4_ID: VERIFIED_GA4_MEASUREMENT_ID },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GA4_ID: LEGACY_GA4_MEASUREMENT_ID },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GA4_ID: 'AW-123456789' },
  ]) {
    const cfg = resolvePageMeasurementConfig({ output: 'index.html', layout: 'standard' }, badEnv);
    assert.equal(cfg.mode, 'disabled', JSON.stringify(badEnv));
  }

  const valid = resolvePageMeasurementConfig(
    { output: 'index.html', layout: 'standard' },
    { ZQ_MEASUREMENT_MODE: 'isolated_test', ZQ_TEST_GTM_ID: 'GTM-TEST9999', ZQ_TEST_GA4_ID: 'G-TEST999999', ZQ_MEASUREMENT_ALLOWED_HOSTS: '127.0.0.1,zqremovalsadelaide.com.au' },
  );
  assert.equal(valid.mode, 'isolated_test');
  assert.equal(isRuntimeMeasurementEligible(valid, { protocol: 'http:', hostname: '127.0.0.1' }), true);
  assert.equal(isRuntimeMeasurementEligible(valid, { protocol: 'https:', hostname: PRODUCTION_HOSTNAME }), false);
});

test('sanitizeMeasurementUrl strips all 22 sensitive parameter classes, fragments, credentials, and repeated dirty UTMs', () => {
  const dirty = [
    'https://user:pass@zqremovalsadelaide.com.au/property-clearance-adelaide/?',
    'gclid=TEST_GCLID&gbraid=TEST_GBRAID&wbraid=TEST_WBRAID&dclid=TEST_DCLID',
    '&fbclid=TEST_FBCLID&msclkid=TEST_MSCLKID',
    '&name=Jane%20Doe&email=jane%40example.invalid&phone=0400111222',
    '&address=12%20Secret%20St&pickup=Burnside&destination=Glenelg',
    '&customer=VIP&notes=Door%20code%201234&token=tok_abc&session=sess_123',
    '&submission_id=3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14',
    '&unknown_param=leak&email=dup%40example.invalid',
    '&utm_source=google&utm_medium=organic&utm_campaign=adelaide_local',
    '&utm_term=private%40example.invalid&utm_content=3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14',
    '#private-fragment',
  ].join('');
  assert.equal(
    sanitizeMeasurementUrl(dirty),
    'https://zqremovalsadelaide.com.au/property-clearance-adelaide/?utm_source=google&utm_medium=organic&utm_campaign=adelaide_local',
  );
  // Repeated UTM where second value carries PII drops the entire key.
  assert.equal(
    sanitizeMeasurementUrl('https://zqremovalsadelaide.com.au/?utm_source=google&utm_source=jane@example.invalid'),
    'https://zqremovalsadelaide.com.au/',
  );
  // Referrers strip ALL query parameters and fragments.
  assert.equal(
    sanitizeMeasurementReferrer('https://mail.example.invalid/inbox?utm_source=mail&token=secret&email=a@b.com#msg'),
    'https://mail.example.invalid/inbox',
  );
  assert.equal(sanitizeMeasurementUrl('javascript:alert(1)'), '');
  // Invalid href falls back to safe origin + pathname without raw query/hash.
  assert.equal(
    resolveSafeDocumentLocation({ href: 'javascript:alert(1)', protocol: 'https:', host: 'zqremovalsadelaide.com.au', pathname: '/property-clearance-adelaide/' }),
    'https://zqremovalsadelaide.com.au/property-clearance-adelaide/',
  );
});

test('normalizeCtaLocation returns only approved fixed values', () => {
  assert.equal(normalizeCtaLocation('header'), 'header');
  assert.equal(normalizeCtaLocation('sticky_cta'), 'footer');
  assert.equal(normalizeCtaLocation('quote_form'), 'form');
  assert.equal(normalizeCtaLocation('hero-section'), 'body');
  assert.equal(normalizeCtaLocation('unknown-random-string'), 'body');
});

test('containsSensitiveData detects PII, phone numbers, UUIDs and forbidden keys', () => {
  assert.equal(containsSensitiveData({ event: 'generate_lead', analytics_allowed: true, page_type: 'moving', lead_type: 'moving', form_name: 'quote_form', service_category: 'removals' }), false);
  assert.equal(containsSensitiveData({ submission_id: 'abc' }), true);
  assert.equal(containsSensitiveData({ lead_id: 'abc' }), true);
  assert.equal(containsSensitiveData({ note: 'jane@example.com' }), true);
  assert.equal(containsSensitiveData({ note: '0433 819 989' }), true);
  assert.equal(containsSensitiveData({ note: '3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f903b14' }), true);
});
