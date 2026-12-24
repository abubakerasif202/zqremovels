# ZQ Removals Adelaide — Phase 3 Rollback Plan

Date: 2026-12-24 (Australia/Adelaide)

## 1. Safe Default Protection

`resolveMeasurementMode(env)` defaults to `legacy` whenever `VERCEL === '1' && VERCEL_ENV === 'production'` and `ZQ_MEASUREMENT_MODE` is unset. Therefore:
- Deploying this branch to production **without** setting `ZQ_MEASUREMENT_MODE=verified_v3` keeps the live site on historical `GTM-WJGKPXFL` and keeps clearance tracking off.
- Production will **never** accidentally switch to the empty `GTM-N5B9KRS4` Version 1 container.

## 2. Fast Rollback Procedures

### Scenario A — Roll Back Website Measurement Mode Only (Fastest, 1–2 minutes)
If `ZQ_MEASUREMENT_MODE=verified_v3` is enabled in Vercel and any issue appears in live telemetry or DebugView:
1. In Vercel project `zq` (`prj_6vIhorJ04HTaDOn6oOSHNsezQ4Oh`) -> **Settings -> Environment Variables** (Production):
   - Change `ZQ_MEASUREMENT_MODE` to `legacy` (or delete the variable to fall back to the built-in `legacy` production default).
2. Trigger a production redeploy of the current commit.
3. Verify live HTML:
   - `/` and `/contact-us/` emit `"mode":"legacy"` and `GTM-WJGKPXFL`.
   - Zero occurrences of `GTM-N5B9KRS4` or `G-887EXC1LVD` in live HTML.
   - `/property-clearance-adelaide/` omits `__zqMeasurementConfig`, `GTM-WJGKPXFL`, `GTM-N5B9KRS4`, and `G-887EXC1LVD`.

### Scenario B — Emergency Kill Switch (Zero Tracking, 1–2 minutes)
If optional scripts must stop completely on all routes:
1. Set `ZQ_MEASUREMENT_MODE=disabled` in Vercel Production environment variables.
2. Redeploy.
3. Verify zero consent banners, zero `gtm.js`, and zero `gtag/js` requests across moving and clearance routes. Public Web3Forms quote submission continues unaffected.

### Scenario C — Roll Back Remote GTM Container (`GTM-N5B9KRS4`)
If an issue originates inside GTM Workspace 2 changes after publication:
1. Open GTM account `6440388753`, container `GTM-N5B9KRS4` (`329393264`).
2. Navigate to **Versions**.
3. Republish the prior known-good version (or Version 1 Empty Container if stopping GTM tags immediately while keeping website code live).
4. Pair with Scenario A (`ZQ_MEASUREMENT_MODE=legacy`) if historical reporting continuity is required.

### Scenario D — Roll Back Git Release
If a code regression occurs beyond measurement configuration:
1. Revert the merge commit via standard PR revert against `main` (never force-push `main`).
2. Historical `G-MNHNPP0087` and `GTM-WJGKPXFL` accounts remain intact and unmodified throughout.

## 3. Data & Customer Flow Safety

- All rollback paths preserve:
  - Direct Web3Forms quote submission (moving & clearance).
  - Native browser validation and 2-second post-confirmation window.
  - All 106 canonical indexable URLs and sitemap integrity.
  - Historical GA4 (`G-MNHNPP0087`) and GTM (`GTM-WJGKPXFL`) access and data.
  - The `$140` disposal fee isolation on `/house-clearance-prices-adelaide/`.
- No historical Google resource was deleted or altered.
