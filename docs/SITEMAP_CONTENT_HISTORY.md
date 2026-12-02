# Sitemap content history

`site-src/data/sitemap-content-history.json` is a committed record of each canonical page's meaningful rendered content hash and, where supported, its historical lastmod. The initial snapshot preserves the previous Git-backed sitemap dates; these are source-history evidence, not independently verified publication timestamps. One page without date evidence remains undated. No dates come from checkout mtimes or the build clock.

Builds read this record without modifying it. Matching content keeps its date even in a shallow checkout without Git history. A new or changed page omits lastmod until its change date is reviewed and recorded. Canonical URLs, sitemap membership and redirects are unaffected.

After a meaningful content change:

1. Run `npm run build`.
2. Run `node scripts/update-sitemap-content-history.mjs --date=YYYY-MM-DD`, using the actual date the content was changed. This only updates records whose content hash changed.
3. Review the JSON diff and commit it with the content change.
4. Rebuild and run `npm test`, `npm run seo:validate`, and `git diff --check`.

The hash covers main content, title, description, canonical and JSON-LD. Script bodies, styles, classes, data attributes, comments and formatting whitespace do not bump the date. Header/footer-only edits do not bump all pages. `--seed` is a one-time migration command and refuses to overwrite existing history.

Use UTC dates: the script rejects a date later than today in UTC.

## Google review counts

The Vercel prebuild refreshes the Google review count from the Places API, so production can quote a newer count than the committed `site-src/data/google-reviews.json`. The fingerprint masks a number that is followed by "reviews" or "Google reviews", so a new review does not drop the lastmod of every page that quotes the count. The rating (for example "5.0") is not masked.

## Production-only content

Vercel production builds with the clearance release flags on (`lib/clearance/activation.server.mjs`). That render adds content that local and CI builds never produce: the homepage property clearance section and the clearance pages. Sitemaps are generated in that production build, so these pages need the hash of the production render.

A record can therefore hold two hashes for the same lastmod: `hash` for the default render and `productionHash` for the live production render. Either one matching emits the lastmod. Clearance pages have only `productionHash`, because local builds do not render them.

After a deploy that changes production-only content:

1. Run `node scripts/update-sitemap-content-history.mjs --production --date=YYYY-MM-DD`. It reads `ai-sitemap.xml` and every listed page from the live site, and records `productionHash` only where the live render matches neither stored hash.
2. To date pages that changed on different days, run it once per date with `--only=/path-a/,/path-b/`.
3. Commit the JSON diff. The dates appear after the next deploy.

A later default-render change to the same page replaces the record and drops its `productionHash`. Rerun `--production` after that change is deployed.
