# 17 — Pull request draft: isolated clearance division preview

**Base:** cached `origin/main` `8fb9268`. **Branch:** `feat/property-clearance-market-expansion`. **Release status:** local review candidate; not an activated clearance business system.

## Summary and why

Introduce an independent, gated review surface for property clearance without changing the removals homepage, prices, booking, quote form or live SEO. The sampled Adelaide market favours assessment-driven written fixed quotes, but provides no comparable published whole-property tariff. Internal proposal data remains unpublished.

## Main changes

- An isolated Astro/static-generator route set with 14 preview-only pages, service-specific scope, CTA paths, responsive branding and noindex.
- A standalone six-step clearance assessment walkthrough and fail-closed enquiry API, including contract tests for accepted/duplicate outcomes using an injected adapter.
- Independent internal pricing with cost, waste class/rates, contingency, credits, gross margin and cents-based GST; an unmounted, approval-gated public estimate component.
- 17 planning, search, pricing, operations, launch and testing documents. No unverified testimonials, unapproved prices or live operational guarantees.

## Preview evidence

[Mobile hub](evidence/chromium-375-hub.webp) · [Tablet hub](evidence/chromium-tablet-hub.webp) · [Desktop hub](evidence/chromium-desktop-hub.webp) · [Mobile walkthrough](evidence/chromium-375-review.webp)

[All routes](07-service-page-architecture.md) · [Test evidence](14-testing-report.md) · [Release gates and rollback](15-deployment-checklist.md)

## Risk and approvals

The shared generator emits no clearance artifacts when disabled, and bypasses moving quote language and conversion decorators for clearance. The enquiry contract touches personal data only in an explicitly assembled, separate live system, which has not been configured. Operational service scope, intake and acknowledgement, photos, tariffs, tracking and publishing remain unapproved or unverified. The native four-lens review approved the disabled candidate and was acknowledged; follow-up advisories are in the testing report. No portal, staff dispatch, booking, customer mailing, Ads, GBP or production modification was made.

Phase 2 supersedes the deployment instructions for local review: see [the Phase 2 release handoff](19-phase-2-release-readiness.md). This report retains the Phase 1 historical evidence.
