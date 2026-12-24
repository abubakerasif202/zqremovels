# ZQ Phase 3C — Production Cache Audit and Asset Versioning Report

- **Branch**: `fix/zq-phase3c-measurement-cache-versioning`
- **Base Production Commit**: `c01a76c94e07958b6be257f845d44fcf2d95313b` (PR #220)
- **Measurement Mode**: `verified_v3`
- **GA4 Measurement ID**: `G-887EXC1LVD`
- **GTM Container**: `GTM-N5B9KRS4` (Version 2 — unchanged)
- **Google Ads (`684-819-0382`)**: PAUSED (unchanged)

## 1. Root Cause Analysis

Returning consented visitors failed to load Phase 3 / Phase 3B tracking because of three interacting defects in asset delivery and HTTP caching:

1. **Unversioned measurement script URLs in generated HTML**:
   - `scripts/build-site.mjs` (`versionPerformanceAssetReferences`) appended `?v=<hash>` only to `premium-*.min.css`, `site.js`, and `site-navigation.mjs`.
   - `/consent-manager.mjs`, `/clearance-analytics.mjs`, `/clearance-quote.mjs`, and `/analytics.mjs` were emitted without any version query parameter or content hash.
   - In addition, standalone Astro route `/book-consultation/` was outside `pages.json` and skipped post-processing entirely, leaving even `/site.js` and CSS unversioned on that route.
2. **Long-lived `stale-while-revalidate` caching on mutable `/consent-manager.mjs`**:
   - `vercel.json` served `/consent-manager.mjs` with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`.
   - Any browser that visited prior to Phase 3 retained the 6,955-byte legacy `/consent-manager.mjs` (which lacked `zq_analytics_ready` and `verified_v3` loading) in HTTP cache for up to 24 hours locally and up to 7 days stale-while-revalidate — blocking tracking for returning consented visitors even after production deployed the 16,934-byte Phase 3B script.
3. **Unconditional `immutable` caching on unversioned `/site.js` and CSS paths**:
   - `vercel.json` applied `public, max-age=31536000, immutable` to `/site.js`, `/premium-site.min.css`, `/premium-home.min.css`, and `/premium-contact.min.css` regardless of whether `?v=<12hex>` was present, and omitted explicit cache rules for `/chunks/:path*`, `/planning/:path*`, `/premium-adelaide-hub.min.css`, and `/premium-clearance.min.css`.

## 2. Deterministic Fingerprinting and Dependency Graph

### Fingerprint Generation Method
- Client bundles are built via `esbuild` in `buildClientBundles()` **before** HTML post-processing in `scripts/build-site.mjs`:
  - `consent-manager.mjs`, `analytics.mjs`, and `clearance-analytics.mjs` are self-contained minified ESM bundles (`bundle: true`, inlining `site-src/data/measurement-config.mjs` — zero unversioned runtime imports).
  - `clearance-quote.mjs` is a self-contained minified ESM bundle (`bundle: true`, inlining `site-src/resources/brief-transfer.mjs`).
  - `site.js` is built with `bundle: true, splitting: true, chunkNames: 'chunks/[name]-[hash]'`, emitting content-addressed chunk filenames (`/chunks/analytics-<hash>.js`, `/chunks/chunk-<hash>.js`).
- Each script receives a deterministic **12-character lowercase hexadecimal SHA-256 fingerprint** computed directly from its emitted bundle bytes:
  - For `site.js`, the SHA-256 digest hashes `site.js` bytes **plus** all sorted `/chunks/*.js` filenames and bytes so any nested change to `analytics.mjs`, `measurement-config.mjs`, `pricing-math.mjs`, `move-draft.mjs`, or `brief-transfer.mjs` invalidates both the chunk filename and `/site.js?v=<hash>`.
- Zero random timestamps or per-request nonces are used. Unchanged source inputs produce byte-identical hashes across rebuilds.
- A deterministic build manifest is emitted to `site-dist/asset-manifest.json` (`Cache-Control: no-cache, must-revalidate`) recording every versioned asset, hash, URL, byte size, and nested chunk dependency.

### Previous vs New Asset URLs (106-Page `verified_v3` Build)

| Asset | Previous URL in HTML (`c01a76c`) | New Deterministic URL (Phase 3C) | Bytes | Nested Dependencies |
| --- | --- | --- | --- | --- |
| `consent-manager.mjs` | `/consent-manager.mjs` | `/consent-manager.mjs?v=4c94b24a73e9` | 16,934 | None (inlines `measurement-config.mjs`) |
| `clearance-analytics.mjs` | `/clearance-analytics.mjs` | `/clearance-analytics.mjs?v=abb1ec19f004` | 11,919 | None (inlines `measurement-config.mjs`) |
| `clearance-quote.mjs` | `/clearance-quote.mjs` | `/clearance-quote.mjs?v=a3e4aa17d841` | 3,960 | None (inlines `brief-transfer.mjs`) |
| `analytics.mjs` | `/analytics.mjs` | `/analytics.mjs?v=1f4819b48114` | 17,620 | None (inlines `measurement-config.mjs`) |
| `site-navigation.mjs` | `/site-navigation.mjs?v=<shared>` | `/site-navigation.mjs?v=4c9439264323` | 4,700 | None |
| `site.js` | `/site.js?v=<shared>` (unversioned on `/book-consultation/`) | `/site.js?v=b583f226e1d2` | 57,716 | `/chunks/analytics-4V552NW4.js`, `/chunks/chunk-J7YGYKIZ.js` |
| Route-scoped CSS bundles | `/premium-*.min.css?v=<shared>` | `/premium-*.min.css?v=b0babbd86f38` | 133 KB - 201 KB | None |
| Planning widgets (6 modules) | `/planning/<module>-<12hex>.mjs` | `/planning/<module>-<12hex>.mjs` | Content-addressed | Inlined via esbuild |

## 3. Previous vs New Cache-Control Policies (`vercel.json` + `site-src/data/cache-policy.mjs`)

| Route / Asset Pattern | Previous `Cache-Control` (`c01a76c`) | New `Cache-Control` (Phase 3C) | Rationale |
| --- | --- | --- | --- |
| HTML documents (`/`, `/:path*/`) | `public, max-age=0, must-revalidate` | `public, max-age=0, must-revalidate` (unchanged) | Ensures returning browsers immediately see new `?v=<hash>` URLs on navigation |
| `/consent-manager.mjs` (unversioned) | `public, max-age=86400, stale-while-revalidate=604800` | `no-cache, must-revalidate` | Removes 24h + 7d SWR stale caching on mutable entrypoint |
| `/consent-manager.mjs?v=[a-f0-9]{12}` | Same as unversioned | `public, max-age=31536000, immutable` | Safe long-lived caching tied to exact SHA-256 content |
| `/clearance-analytics.mjs`, `/clearance-quote.mjs`, `/analytics.mjs`, `/site-navigation.mjs` (unversioned) | Default (`max-age=0, must-revalidate`) | `no-cache, must-revalidate` | Explicit revalidation for mutable entrypoints |
| Same 4 scripts with `?v=[a-f0-9]{12}` | Default | `public, max-age=31536000, immutable` | Safe immutable caching when content-hashed |
| `/site.js` (unversioned) | `public, max-age=31536000, immutable` | `no-cache, must-revalidate` | Fixes dangerous immutable caching on unversioned `/site.js` |
| `/site.js?v=[a-f0-9]{12}` | `public, max-age=31536000, immutable` | `public, max-age=31536000, immutable` | Preserves fast immutable caching for versioned bundle |
| `/premium-*.min.css` (unversioned vs `?v=[a-f0-9]{12}`) | Mixed (`immutable` on 3 files, none on 2 files) | `no-cache, must-revalidate` unversioned; `public, max-age=31536000, immutable` with `?v=[a-f0-9]{12}` | Uniform across all 5 route-scoped stylesheets |
| `/chunks/:path*`, `/planning/:path*` | Default | `public, max-age=31536000, immutable` | Content-addressed filenames safe for 1-year immutable cache |
| `/asset-manifest.json` | N/A | `no-cache, must-revalidate` | Always revalidates manifest metadata |
| `/fonts/:path*`, `/media/:path*`, `/brand-logo.webp`, `/zq-removals-social-share.webp` | `public, max-age=31536000, immutable` | `public, max-age=31536000, immutable` (unchanged) | Preserves efficient static media caching |
| `/brand-logo-:size.webp` | `public, max-age=604800, stale-while-revalidate=86400` | `public, max-age=604800, stale-while-revalidate=86400` (unchanged) | Preserved |
| `/sitemap*.xml` | `public, max-age=3600` | `public, max-age=3600` (unchanged) | Preserved |

## 4. Complete Production HTML Audit (153 Generated HTML Files / 106 Canonical URLs)

Verified programmatically in `tests/phase3c-cache-versioning.test.mjs`:
- Unversioned script or stylesheet references across all 153 built HTML files (including `/book-consultation/`, `/404.html`, `/thank-you/`, `/get-clearance-quote/`): **`0`**
- Asset hash mismatches against `asset-manifest.json`: **`0`**
- Duplicate script loaders on any page: **`0`**
- Missing nested chunk files or broken imports: **`0`**
- Service worker registrations across the entire build: **`0`**
- Historical tracking IDs (`G-MNHNPP0087`, `GTM-WJGKPXFL`, `GTM-M63JKBG7`) in `verified_v3` HTML: **`0`**
