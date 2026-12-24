import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const layout = readFileSync(new URL('../src/layouts/Layout.astro', import.meta.url), 'utf8');
const rawBoot = layout.match(/<script is:inline set:html=\{`\s*([\s\S]*?)`\s*\}\s*\/>/)?.[1];
assert.ok(rawBoot, 'inline consent boot runs before optional tag code');

function bootConsent(cookie = '', config = { mode: 'verified_v3', pageType: 'moving', serviceCategory: 'removals', gtmId: 'GTM-N5B9KRS4', gaMeasurementId: null }) {
  const script = rawBoot.replace('${measurementConfigJson}', JSON.stringify(config));
  const context = {
    document: { cookie },
    window: {},
    Date,
    JSON,
    Number,
    Object,
  };
  context.window = context;
  vm.runInNewContext(script, context);
  return context;
}

test('no saved user choice establishes all-denied Google consent defaults locally', () => {
  const result = bootConsent();
  assert.equal(result.dataLayer.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(result.dataLayer[0]))), ['consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  }]);
});

test('verified_v3 restores only analytics consent and keeps advertising denied even if old cookie had advertising true', () => {
  const choice = { version: 1, analytics: true, advertising: true, updatedAt: Date.now() };
  const result = bootConsent(`zq_consent_v1=${encodeURIComponent(JSON.stringify(choice))}`);
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(result.dataLayer[0]))), ['consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  }]);
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(result.dataLayer[1]))), ['consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  }]);
  assert.equal(result.__zqConsentChoice.analytics, true);

  const expired = bootConsent(`zq_consent_v1=${encodeURIComponent(JSON.stringify({ ...choice, updatedAt: Date.now() - 181 * 24 * 60 * 60 * 1000 }))}`);
  assert.equal(expired.dataLayer.length, 1);
  assert.equal(expired.dataLayer[0][2].analytics_storage, 'denied');
});

test('optional tag loaders are created only by the consent manager', () => {
  assert.match(layout, /src="\/consent-manager\.mjs"/);
  assert.doesNotMatch(layout, /src=["']https:\/\/www\.googletagmanager\.com\/gtm\.js/);
  assert.doesNotMatch(layout, /ns\.html\?id=/);
  assert.match(readFileSync(new URL('../consent-manager.mjs', import.meta.url), 'utf8'), /function loadOptionalTags/);
});
