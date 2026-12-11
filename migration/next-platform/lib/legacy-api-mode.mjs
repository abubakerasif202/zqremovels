/** @param {NodeJS.ProcessEnv} env */
export function legacyApisEnabled(env) {
  return env.VERCEL === '1'
    && env.VERCEL_ENV === 'production'
    && (!env.VERCEL_TARGET_ENV || env.VERCEL_TARGET_ENV === 'production')
    && env.ZQ_LEGACY_APIS_ENABLED === '1';
}
