# 07 — SEO Monitoring & Measurement Plan

Use existing repo scripts with authenticated GSC access (no paid tools or unapproved automations):

```bash
# Weekly GSC pull & opportunity review
npm run gsc:fetch
npm run gsc:opportunities

# Local technical, schema & internal link audits
npm run build
npm run seo:validate
npm run seo:schema
npm run seo:links
node scripts/live-seo-crawl.mjs docs/seo/next-phase
```

## Weekly KPI Scorecard

- **Property totals (7d / 28d / 90d):** Organic clicks, impressions, CTR, average position (baseline 28d: **83 clicks, 19,241 impressions, 0.43% CTR, pos 34.68**).
- **Brand vs non-brand split:** Protect `zq removals` (#1.41) & `zq removals adelaide` (#1.93); track non-branded commercial growth separately.
- **Priority ranking checkpoints:**
  - `cheap removalists adelaide`: 10.99 → target top 5
  - `affordable removalists adelaide`: 10.28 → target top 5
  - `commercial removalists adelaide`: 11.26 → target top 10
  - `adelaide hills removals`: 9.53 → target top 5
  - `removalists adelaide`: 18.42 → target top 10
  - `same day removalists`: 20.56 → target top 10
- **Experiment review date:** Re-evaluate `FROZEN_SEARCH_PRESENTATION` titles after **2026-12-31** once finalized post-experiment GSC data covers a full 28-day window.
- **Technical health:** 0 broken internal links, 0 sitemap noindex URLs, 0 JSON-LD errors, Ahrefs duplicate-sitemap warning cleared after deploy.
- **Conversions (verified_v3):** Track organic quote submissions & click-to-call events via existing GA4/GTM setup without altering configuration. **Keep Google Ads paused.**
