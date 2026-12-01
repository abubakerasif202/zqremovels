// Record approved service, publication and provider evidence in a reviewed launch revision.
// Launch approval from the owner, 2026-12-01, including search indexing. Pricing,
// estimator, photos and analytics have no recorded evidence and stay blocked.
export const approvedClearanceRelease = Object.freeze({
  // Owner confirmed services, area, capacity, insurance, disposal, quote terms, GST and retention.
  serviceScope: true,
  // Owner asked for the deployed release to be switched on.
  publicRelease: true,
  // Owner approved indexing rubbish removal, rental property clearance, commercial clearance
  // and pre-sale property clearance on 2026-12-02. Clearance utility routes stay noindex.
  indexableRoutes: true,
  // Real Upstash rehearsal: single admission, replay, conflict, 30-day TTL and retry. Later queue
  // script changes ran on a local Redis; confirm them with the production test enquiry.
  durableAdmission: true,
  // Real Resend rehearsal: owner confirmed the customer acknowledgement arrived.
  customerMail: true,
  // Staff email with its enquiry reference: sent once, de-duplicated on retry, owner confirmed receipt.
  staffMail: true,
});

export function clearanceBuildMode(env, { localReview = false, evidence = approvedClearanceRelease } = {}) {
  if (env.VERCEL === '1') {
    if (localReview) return 'off';
    if (env.VERCEL_ENV === 'preview' && env.ZQ_CLEARANCE_MODE === 'preview') return 'hosted-review';
    if (env.VERCEL_ENV === 'production' && clearanceReadiness(env, evidence).ready) return 'live';
    return 'off';
  }
  return localReview ? 'local-review' : 'off';
}

export const clearanceCapabilityFlags = Object.freeze({
  publicPages: 'ZQ_CLEARANCE_PUBLIC_PAGES',
  indexing: 'ZQ_CLEARANCE_INDEXING',
  publicPricing: 'ZQ_CLEARANCE_PUBLIC_PRICING',
  estimator: 'ZQ_CLEARANCE_ESTIMATOR',
  liveEnquiries: 'ZQ_CLEARANCE_LIVE_ENQUIRIES',
  customerAcknowledgements: 'ZQ_CLEARANCE_CUSTOMER_ACKNOWLEDGEMENTS',
  staffNotifications: 'ZQ_CLEARANCE_STAFF_NOTIFICATIONS',
  privatePhotos: 'ZQ_CLEARANCE_PRIVATE_PHOTOS',
  analytics: 'ZQ_CLEARANCE_ANALYTICS',
});

const requirements = {
  publicPages: { proof: {
    serviceScope: 'Approve service scope, area, and operational readiness.',
    publicRelease: 'A reviewed public publishing binding is not installed.',
  } },
  indexing: { needs: ['publicPages'], proof: { indexableRoutes: 'No URL has an approved indexing decision.' } },
  publicPricing: { needs: ['publicPages'], proof: { approvedTariff: 'No approved customer tariff, disposal cost evidence or tax review.' } },
  estimator: { needs: ['publicPages'], proof: {
    approvedTariff: 'No approved customer tariff.',
    estimatorRelease: 'No approved estimator policy or tested public mounting.',
  } },
  liveEnquiries: { needs: ['publicPages'], proof: {
    durableAdmission: 'No approved durable admission adapter is bound: verify atomic unique lead/outbox, replay, quotas and retention.',
  } },
  customerAcknowledgements: { needs: ['liveEnquiries'], proof: {
    customerMail: 'Requires an approved customer mail sender and delivery evidence.',
  } },
  staffNotifications: { needs: ['liveEnquiries'], proof: {
    staffMail: 'Requires an approved staff destination and tested queue delivery.',
  } },
  privatePhotos: { needs: ['liveEnquiries'], proof: {
    privateMedia: 'No approved private photo store, retention rules, scanning or controlled retrieval.',
  } },
  analytics: { needs: ['publicPages'], proof: {
    consentedAnalytics: 'No approved consent-gated clearance event destination or verified PII-free tracking.',
  } },
};

export function clearanceReadiness(env, evidence = approvedClearanceRelease) {
  // Evidence is supplied by reviewed server bindings, never copied from env.
  // This candidate ships without production evidence or a live binding.
  const resolved = new Map();
  const capabilities = Object.entries(clearanceCapabilityFlags).map(([name, flag]) => {
    const { needs = [], proof } = requirements[name];
    const blockers = [
      ...needs.filter(key => !resolved.get(key)).map(key => key === 'liveEnquiries'
        ? 'Requires validated live intake.' : 'Requires approved public clearance pages.'),
      ...Object.entries(proof).filter(([key]) => evidence[key] !== true).map(([, message]) => message),
    ];
    const requested = env[flag] === '1';
    const enabled = requested && blockers.length === 0;
    resolved.set(name, enabled);
    return { name, flag, requested, enabled, blockers };
  });
  const required = ['publicPages', 'liveEnquiries', 'customerAcknowledgements', 'staffNotifications'];
  return {
    ready: required.every(name => resolved.get(name)) && capabilities.every(item => !item.requested || item.enabled),
    capabilities,
  };
}
