# Technical validation

- Node 22.24.0 and locked `npm ci`. No dedicated lint command in the project.
- Clean production-source baseline passed build and SEO validation. The unit runner reported 761 passes and three skips.
- Production-shaped build used fake provider values and never submitted an enquiry. It passed SEO validation for 91 rendered pages and emitted the same 89 unique sitemap URLs as production. The 89 sitemap pages had indexable apex canonicals, matching Open Graph URLs and parseable JSON-LD. All five new link destinations were canonical. Every sitemap page had at least one inbound link from another sitemap page.
- The live crawl returned HTTP 200 directly for all 89 sitemap pages. All ten homepage and ten nested URL probes reached the apex and all nested probes retained the query parameter. Historical apartment and furniture aliases reached their expected replacements. The existing house-clearance route returned HTTP 301.
- Dependency audit reported four moderate findings in the existing lockfile and zero high or critical findings. Dependency remediation remains a separate change.
- The original mounted checkout was dirty and preserved. Early overlapping runs against a shared generated directory produced file-not-found and browser failures. Clean baseline, fixture output and stable browser snapshots were used to avoid that race.
- The named Search Console export was outside the repository. The in-repo Search Console fetcher is a separate tool. In the exporter, parse an optional `position` into null, serialise it as a blank CSV cell and cover rows with absent position and a present numeric position. Preserve report schemas and do not infer Discover or News traffic from incomplete exports.
- The production-shaped run passed all 10 focused growth and indexed-clearance assertions. The targeted readability audit passed across five pages with zero axe rule failures, overflows, solid button contrast failures or clipped controls.
