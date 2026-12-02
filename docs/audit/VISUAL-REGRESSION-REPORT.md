# UFO LABZ — Final Visual Regression & Asset Verification Report

**Branch:** `fix/ufolabz-production-stability`  
**Audit Date:** 2026-12-02  
**Target:** `https://ufolabz.com` (Production) vs `http://127.0.0.1:3000` (Local Production Build)

---

## 1. Executive Summary & Verification Matrix

| Category | Status | Scope / Observed Result |
| :--- | :--- | :--- |
| **TypeScript (`npx tsc --noEmit`)** | **PASS** | Exited with code 0 after final edits |
| **ESLint (`npm run lint`)** | **PASS** | 0 errors; non-blocking `@next/next/no-img-element` & `react-hooks/exhaustive-deps` warnings |
| **Unit Tests (`npx vitest run`)** | **PASS** | 2 test files, 11 tests passed |
| **Next.js Production Build (`npm run build`)** | **PASS** | Exited with code 0 |
| **Chromium E2E (`image-integrity.spec.ts`)** | **PASS** | 6/6 tests passed (27 routes across 6 languages, all 7 products/flavours, cart drawer & cart page thumbnails, hidden/SVG assets, payload duplicate check, 12 viewport screenshots) |
| **Firefox E2E (`image-integrity.spec.ts`)** | **PASS** | 6/6 tests passed after adding `sizes` to Cart/Stack `<Image fill>` and step-scrolling for lazy-loaded images |
| **Chromium E2E (`storefront.spec.ts`)** | **PASS** | 7/7 tests passed in full multi-browser run |
| **Firefox E2E (`storefront.spec.ts`)** | **PARTIAL / FAIL** | 6/7 passed; `Batch 01 countdown` timed out at 60s on `page.goto('/', { waitUntil: 'networkidle' })` |
| **WebKit E2E (`playwright test --project=webkit`)** | **BLOCKED / FAIL** | 5/13 passed; 6 tests aborted mid-navigation (`webkit-2388` macOS headless WebProcess crash on multi-route navigation), 2 tests hit `<html ...> intercepts pointer events` on `Add to Cart` click |
| **Public Asset Integrity (`public/`)** | **PASS** | 52/52 image files verified valid via Python PIL `im.verify()`, 0 corrupted files |
| **Email Template Images** | **PASS** | 7/7 unique external URLs returned HTTP 200; all `<img>` tags include `alt` and explicit `width` |

---

## 2. Production (`https://ufolabz.com`) vs Local Build Comparison

Screenshots saved under `docs/audit/screenshots/prod-vs-local/` (`prod-*.png` vs `local-*.png` at `1440x900`).

| Page | Production (`https://ufolabz.com`) | Local (`http://127.0.0.1:3000`) |
| :--- | :--- | :--- |
| `/` (FR Home) | Timeout (30,000 ms on `load`) | HTTP 200, 8 `<img>`, 0 broken, 1,757,496 B |
| `/en` (EN Home) | HTTP 200, 8 `<img>`, 0 broken, 1,757,456 B | HTTP 200, 8 `<img>`, 0 broken, 131,290 B (cached logo) |
| `/en/products` | HTTP 200, 7 `<img>`, 0 broken | HTTP 200, 7 `<img>`, 0 broken, 131,290 B |
| `/en/products/astro-creatine` | **HTTP 200, 21 `<img>`, 10 BROKEN, 9 HTTP 402 errors** on `/_next/image` | HTTP 200, 21 `<img>`, 0 broken, 0 failed HTTP, 1,115,276 B |
| `/en/build-your-stack` | Reachable (`200`) | HTTP 200, 14 `<img>`, 0 broken, 500,120 B |
| `/en/tools` | HTTP 200, 2 `<img>`, 0 broken | HTTP 200, 2 `<img>`, 0 broken |
| `/en/pages/affiliate` | HTTP 200, 2 `<img>`, 0 broken | HTTP 200, 2 `<img>`, 0 broken |
| `/en/pages/contact` | HTTP 200, 2 `<img>`, 0 broken | HTTP 200, 2 `<img>`, 0 broken |

**Root Cause of Production Breakage:** Production's Vercel `/_next/image` optimizer returned **HTTP 402 (Payment/Quota Limit)** on `astro-creatine.png` and `posters/astro-creatine/[1-6].png`.

---

## 3. Code Fixes Applied in This Verification Pass

1. **`components/stack/BuildYourStackClient.tsx`**: Added explicit `sizes="80px"`, `sizes="48px"`, and `sizes="140px"` to `<Image fill>` elements so Next.js serves appropriately sized thumbnails instead of `w=3840`.
2. **`components/cart/CartDrawer.tsx`**: Added `sizes="64px"` to the cart item thumbnail `<Image fill>`.
3. **`app/(store)/cart/page.tsx`**: Added `sizes="(max-width: 640px) 100vw, 96px"` to the cart line-item `<Image fill>`.
4. **`playwright.config.ts`**: Configured multi-browser `projects` (`chromium`, `firefox`, `webkit`) using Playwright's installed browser engines (`workers: 1`, `timeout: 60_000`).
5. **`tests/e2e/image-integrity.spec.ts`**: Extended coverage to all 7 active product/flavour slugs (container, cart drawer, cart page), hidden/dynamic SVG & opacity checks, and duplicate image download checks.
6. **`.github/workflows/ci.yml`**: Added CI pipeline running type-check, lint, Vitest, production build, and Playwright across `chromium`, `firefox`, and `webkit`.

---

## 4. Payload & Performance Observations

- **Largest local unoptimized static assets:**
  - `public/images/ufo-logo-new.png` (`1421x524`, `831.1 KB` / `851,081 B` on wire) — rendered via `<img>` in `HeroSection.tsx`.
  - `public/images/ufolabz-logo.png` (`1230x1232`, `757.0 KB`) — rendered via `<img>` in `Navbar.tsx` and `Footer.tsx` (also duplicated in `public/images/ufolabz-emblem.png` and `public/images/ufoloabz-logo.png`).
  - `public/images/products/posters/<slug>/[1-6].png` (30 files, `1254x1254`, `2,338.2 KB`–`2,832.6 KB` source PNGs).
- **Page payloads measured on `http://127.0.0.1:3000`:**
  - `/` (cold load): `1,757,496 B` across 7 image requests.
  - `/en/products`: `131,290 B` across 6 image requests.
  - `/en/products/astro-creatine`: `1,115,276 B` across 19 image requests.
  - `/en/build-your-stack`: `500,120 B` across 9 image requests.
