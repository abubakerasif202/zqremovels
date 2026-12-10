// The first Git deployment can build before the branch variable is configured.
function isReviewPreview(env) {
  return env.VERCEL === "1" && env.VERCEL_ENV === "preview" &&
    (env.ZQ_CLEARANCE_MODE === "preview" ||
      env.VERCEL_GIT_COMMIT_REF === "feat/phase-14-clearance-seo-homepage");
}

module.exports = { isReviewPreview };
