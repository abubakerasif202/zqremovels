/** @param {NodeJS.ProcessEnv} env */
export function resolveIndexingMode(env) {
  const indexingFixture = env.ZQ_LOCAL_INDEXING_FIXTURE === '1';
  if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV) {
    // The opt-in authorizes the build mode, not access. Verify Vercel Deployment
    // Protection on the actual Preview deployment independently.
    if (indexingFixture || env.VERCEL !== '1' || env.VERCEL_ENV !== 'preview'
      || (env.VERCEL_TARGET_ENV && env.VERCEL_TARGET_ENV !== 'preview')
      || env.ZQ_VERCEL_PREVIEW !== '1') {
      throw new Error('Phase 16 hosting is restricted to explicitly opted-in protected Vercel Preview builds.');
    }
    return 'hosted-preview';
  }
  if (!indexingFixture) return 'local';
  if (env.NODE_ENV !== 'production' || env.CI || env.ZQ_CLEARANCE_LOCAL_DB
    || env.ZQ_MOVING_LOCAL_DB || env.ZQ_BOOKING_LOCAL_DB) {
    throw new Error('The indexing fixture is restricted to local production-mode rendering without intake fixtures.');
  }
  return 'local-indexing-fixture';
}
