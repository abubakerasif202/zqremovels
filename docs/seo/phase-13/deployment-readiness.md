# Deployment readiness and rollback

Production starts at GitHub deployment 8354391638 for `d69c64a1a0952864202bc81d6a6497101fb1f09b`. Phase 13 is for review only. Any preview must be protected from indexing. Preserve all domain aliases, trailing slashes and production settings.

Before release, review the patch, verify checks and the protected preview, then obtain explicit owner approval. Use the existing production release procedure. Compare the deployed commit with the reviewed revision and repeat the sitemap, canonical, redirect and consent checks. Record the new deployment ID only after release.

If an approved production release fails, halt further changes and use the owner-authorised Vercel rollback to the last known-good production deployment. Recheck the deployed revision, 89 sitemap URLs and conversion paths. Use an ordinary reviewed revert if a source fix is needed.
