import assert from 'node:assert/strict';
import test from 'node:test';
import { clearanceBuildMode, clearanceReadiness, clearanceCapabilityFlags } from '../lib/clearance/activation.server.mjs';

test('an inherited preview request is effective only in Vercel Preview', () => {
  const request = { ZQ_CLEARANCE_MODE: 'preview' };
  for (const env of [
    request, { ...request, NODE_ENV: 'production' }, { ...request, CI: 'true' },
    { ...request, VERCEL_ENV: 'preview' }, { ...request, VERCEL: '1', VERCEL_ENV: 'production' },
    { ...request, VERCEL: '1', VERCEL_ENV: 'development' },
    { ...request, ZQ_CLEARANCE_ASTRO_REVIEW: '1' },
  ]) assert.equal(clearanceBuildMode(env), 'off');
  assert.equal(clearanceBuildMode({ ...request, VERCEL: '1', VERCEL_ENV: 'preview' }), 'hosted-review');
});

test('only the explicit local review command selects the dedicated review build', () => {
  assert.equal(clearanceBuildMode({ NODE_ENV: 'production', CI: 'true' }, { localReview: true }), 'local-review');
  assert.equal(clearanceBuildMode({ VERCEL: '1', VERCEL_ENV: 'production' }, { localReview: true }), 'off');
  assert.equal(clearanceBuildMode({ VERCEL: '1', VERCEL_ENV: 'preview' }, { localReview: true }), 'off');
});

test('readiness never treats requested flags or provider strings as live capability', () => {
  const clean = clearanceReadiness({});
  assert.equal(clean.ready, false);
  assert.equal(clean.capabilities.length, 9);
  assert.ok(clean.capabilities.every(({ requested, enabled }) => !requested && !enabled));
  const env = Object.fromEntries(Object.values(clearanceCapabilityFlags).map(flag => [flag, '1']));
  env.ZQ_CLEARANCE_ADMISSION_PROVIDER = 'synthetic-secret-value';
  assert.deepEqual(
    clearanceReadiness(env).capabilities.filter(item => item.enabled).map(item => item.name),
    ['publicPages', 'indexing', 'liveEnquiries', 'customerAcknowledgements', 'staffNotifications'],
  );
  const requested = clearanceReadiness(env, {});
  assert.ok(requested.capabilities.every(({ requested, enabled, blockers }) => requested && !enabled && blockers.length));
  assert.doesNotMatch(JSON.stringify(requested), /synthetic-secret-value/);
  assert.ok(requested.capabilities.find(({ name }) => name === 'customerAcknowledgements').blockers.some(message => /intake/i.test(message)));
  assert.ok(requested.capabilities.find(({ name }) => name === 'publicPricing').blockers.some(message => /tariff/i.test(message)));
  assert.ok(requested.capabilities.find(({ name }) => name === 'publicPages').blockers.some(message => /scope/i.test(message)));
});

test('reviewed readiness evidence and request flags are both required, with capability prerequisites enforced', () => {
  const env = Object.fromEntries(Object.values(clearanceCapabilityFlags).map(flag => [flag, '1']));
  const state = (evidence, settings = env) => Object.fromEntries(clearanceReadiness(settings, evidence).capabilities.map(item => [item.name, item.enabled]));
  const evidence = { serviceScope: true, publicRelease: true, indexableRoutes: true, approvedTariff: true };
  assert.equal(state(evidence).publicPages, true);
  assert.equal(state(evidence).indexing, true);
  assert.equal(state(evidence).publicPricing, true);
  assert.equal(state({ ...evidence, durableAdmission: true, customerMail: true }).liveEnquiries, true);
  assert.equal(state({ ...evidence, customerMail: true }).customerAcknowledgements, false);
  assert.equal(state({ ...evidence, durableAdmission: true, privateMedia: true }).privatePhotos, true);
  assert.equal(state({ ...evidence, durableAdmission: true, privateMedia: true }, { ...env, ZQ_CLEARANCE_PRIVATE_PHOTOS: '0' }).privatePhotos, false);
  assert.equal(state(evidence, { ...env, ZQ_CLEARANCE_PUBLIC_PAGES: '0' }).publicPricing, false);
  assert.equal(state({ ...evidence, approvedTariff: 'true' }).publicPricing, false);
});
