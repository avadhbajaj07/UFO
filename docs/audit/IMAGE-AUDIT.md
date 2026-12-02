# UFO LABZ — Complete Image & Visual Asset Audit

**Branch:** `fix/ufolabz-production-stability`  
**Audit Date:** 2026-12-02

## 1. Scope
Audited all visual assets across all 6 locales (`fr`, `en`, `de`, `it`, `es`, `pt`), including:
- Homepage hero & saucer emblem
- Product container 3D renders & flavor variations
- Product detail galleries & 30 supporting lab infographic posters
- Shop catalog, Category filters, Build Your Stack, Cart Drawer, Cart, Checkout, Affiliate, Calculators, Logos, Favicon, and Open Graph / Email assets

## 2. Root Causes Identified & Fixed

| ID | Severity | Issue | Root Cause | Fix Implemented |
|---|---|---|---|---|
| **IMG-01** | **P0** | Broken email product image (`blast-pre-workout.png` -> HTTP 400) | `lib/email/calculator-results-email.ts` referenced `blast-pre-workout.png` instead of `blast-pre-workout-energy.png`. | Updated to `blast-pre-workout-energy.png` (HTTP 200). |
| **IMG-02** | **P0** | Broken email logo (`product-images/ufo-logo-new.png` -> HTTP 400) | `lib/email/calculator-results-email.ts` pointed to non-existent Supabase bucket path for logo. | Updated to verified Cloudinary logo URL `https://res.cloudinary.com/dm4jfxbcs/image/upload/v1794414758/ufoloabz-logo_etekla.png` (HTTP 200). |
| **IMG-03** | **P1** | Missing `/favicon.ico` (HTTP 404 on every page load) | No `public/favicon.ico` file or `icons` metadata in `app/layout.tsx`. | Generated `public/favicon.ico` (16x16, 32x32, 48x48) from `public/images/ufolabz-logo.png` and added `icons` metadata to `app/layout.tsx`. |
| **IMG-04** | **P1** | Broken fallback path for Collagen in `posters.ts` | `ensureProductImages` used `/images/products/${product.slug}.png`, which resolved to non-existent `astro-collagen-peptide.png` instead of `nova-marine-collagen.png`. | Created centralized [lib/products/images.ts](file:///Users/shikha/UFO/lib/products/images.ts) (`PRODUCT_IMAGE_MAP` + `getCanonicalProductImage`) and wired into `posters.ts` & `CartDrawer.tsx`. |
| **IMG-05** | **P2** | Draft/excluded product external image 404 | Excluded `iso-whey-zero-907g` (`status = 'draft'`) points to external `nutrifitness.ch/.../ISO-WHEY-ZERO.png.webp` (404). | Excluded from all public storefront routes via `isExcludedPublicProductSlug`; documented in `MISSING-ASSETS.md`. |
