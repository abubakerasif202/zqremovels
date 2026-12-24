# ZQ Phase 3B — Content Security Policy (CSP) Audit and Hardening Report

- **Branch**: `fix/zq-phase3-analytics-privacy-hardening`
- **Single Source of Truth**: `site-src/data/csp-policy.mjs` (`PRODUCTION_CSP_HEADER`)
- **Applied Routes (`vercel.json`)**: `/`, `/:path*/`, `/:path*` (all three route blocks now match `PRODUCTION_CSP_HEADER` byte-for-byte)
- **Automated Enforcement Tests**: `tests/csp-ads-connect.test.mjs`, `tests/seo-v7.test.mjs`, `tests/phase3b-privacy-csp.spec.ts`

## 1. Why CSP Hardening Was Required

Offline validation of Phase 3 (`0b1ba1e`) showed that even with Google Ads (`684-819-0382`) paused, zero Google Ads tags in GTM Version 2, and `ad_storage` / `ad_user_data` / `ad_personalization` set to `denied` (`gcs=G101`, `npa=1`, `pscdl=denied`), the linked GA4-to-Ads integration (`__ccd_ga_ads_link`) emitted conversion requests to:

- `https://pagead2.googlesyndication.com/measurement/conversion?...&fmt=8` (via `connect-src`)
- Automatic fallback `https://pagead2.googlesyndication.com/measurement/conversion?...&fmt=3` (via `img-src`)

on both `generate_lead` (moving) and `clearance_enquiry_accepted` (clearance).

Because the GA4-to-Google-Ads account link must remain intact while Google Ads remains paused, enforceable browser-side CSP restrictions were required across both `connect-src` and `img-src` (plus `script-src`).

## 2. Full 106-Page Production Asset Origin Inventory

All 106 canonical production pages in the `verified_v3` build (plus CSS, JS, and non-indexable templates) were programmatically inventoried before tightening `img-src`:

| Asset Category | Count / Scope | Verified Origins | Notes |
| --- | --- | --- | --- |
| HTML `<img>` elements (all 106 pages) | 28 unique image files | `'self'` only | Zero external `<img>` URLs across all 106 pages |
| CSS `url(...)` references | 19 `data:image/svg+xml` icons/masks/select arrows in `premium-site.css` | `'self'`, `data:` | `data:` is genuinely required; `blob:` is not required and omitted |
| `<iframe>` embeds | 0 static iframes | `'self'`, `https://www.google.com`, `https://www.google.com.au` | Retained in `frame-src` for Google Maps embed support |
| Google Maps JS API (`site.js`) | Dynamic map/places support | `https://maps.googleapis.com`, `https://maps.gstatic.com`, `https://*.ggpht.com`, `https://*.googleusercontent.com` | Explicit allowlist for map tiles, markers, and review/place imagery |
| Google Fonts | Web fonts (`site-src` templates) | `style-src: https://fonts.googleapis.com`, `font-src: https://fonts.gstatic.com` | Unchanged |
| Analytics (GA4 & GTM v2) | Moving (`GTM-N5B9KRS4`), Clearance (`G-887EXC1LVD`) | `https://www.google-analytics.com`, `https://analytics.google.com`, `https://region1.google-analytics.com`, `https://www.googletagmanager.com` | Required for GA4 collection and GTM container |
| Moving Quote Form | Public quote submission | `form-action` & `connect-src`: `https://api.web3forms.com` | Preserved intact |
| Stale Drift Removed (`/:path*`) | Previously drifted `form-action` | Removed `https://formsubmit.co` from `/:path*` | All three `vercel.json` blocks are now identical |

## 3. Before vs After CSP Comparison

| Directive | Before (PR #219 / `0b1ba1e`) | After (Phase 3B / `PRODUCTION_CSP_HEADER`) | Security & Privacy Impact |
| --- | --- | --- | --- |
| `default-src` | `'self'` | `'self'` | Unchanged |
| `base-uri` | `'self'` | `'self'` | Unchanged |
| `form-action` | `'self' https://api.web3forms.com` (drifted on `/:path*` with `https://formsubmit.co`) | `'self' https://api.web3forms.com` (uniform across all 3 blocks) | Removed stale `formsubmit.co` drift |
| `frame-ancestors` | `'self'` | `'self'` | Unchanged |
| `img-src` | `'self' data: https:` | `'self' data: https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://maps.googleapis.com https://maps.gstatic.com https://*.ggpht.com https://*.googleusercontent.com` | Replaced blanket `https:` wildcard with explicit allowlist; blocks advertising `fmt=3` pixel fallbacks |
| `script-src` | `'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://maps.googleapis.com https://maps.gstatic.com` | `'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://maps.googleapis.com https://maps.gstatic.com` | Removed `https://www.googleadservices.com` |
| `style-src` | `'self' 'unsafe-inline' https://fonts.googleapis.com` | `'self' 'unsafe-inline' https://fonts.googleapis.com` | Unchanged |
| `font-src` | `'self' https://fonts.gstatic.com` | `'self' https://fonts.gstatic.com` | Unchanged |
| `connect-src` | `'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.googleadservices.com https://pagead2.googlesyndication.com https://ad.doubleclick.net https://stats.g.doubleclick.net https://www.google.com https://api.web3forms.com https://maps.googleapis.com https://maps.gstatic.com` | `'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://api.web3forms.com https://maps.googleapis.com https://maps.gstatic.com` | Removed `pagead2.googlesyndication.com`, `www.googleadservices.com`, `ad.doubleclick.net`, `stats.g.doubleclick.net`, and `www.google.com` |
| `frame-src` | `'self' https://www.google.com https://www.google.com.au` | `'self' https://www.google.com https://www.google.com.au` | Preserved Google Maps embeds |
| `object-src` | `'none'` | `'none'` | Unchanged |
| `upgrade-insecure-requests` | Present | Present | Unchanged |

## 4. Exact Production CSP Header String

```text
default-src 'self'; base-uri 'self'; form-action 'self' https://api.web3forms.com; frame-ancestors 'self'; img-src 'self' data: https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://maps.googleapis.com https://maps.gstatic.com https://*.ggpht.com https://*.googleusercontent.com; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://api.web3forms.com https://maps.googleapis.com https://maps.gstatic.com; frame-src 'self' https://www.google.com https://www.google.com.au; object-src 'none'; upgrade-insecure-requests
```

## 5. Visual and Asset Regression Verification

Tested across 10 representative moving and clearance routes (`/`, `/contact-us/`, `/about/`, `/office-removals-adelaide/`, `/removalists-adelaide-prices/`, `/removalists-salisbury/`, `/property-clearance-adelaide/`, `/house-clearance-prices-adelaide/`, `/get-clearance-quote/`, `/clearance-guides/how-house-clearance-works-adelaide/`) at Desktop (`1440px`) and Mobile (`390px`) with `<details>` photo galleries expanded and before/after screenshots inspected:

- Broken images: `0` across all 28 viewport/route checks
- Horizontal overflow: `0` across all 28 checks
- Unexpected CSP violations: `0` across all 28 checks
- Console errors: `0` across all 28 checks
- Visual comparison (`before` vs `after` CSP): pixel-consistent typography, SVG icons, logos, imagery, pricing cards, and consent UI.
