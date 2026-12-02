# UFO LABZ — Automated Test Results

**Branch:** `fix/ufolabz-production-stability`  
**Date:** 2026-12-02

## 1. TypeScript & Linting
- `npx tsc --noEmit`: **PASSED** (0 errors)
- `npm run lint` (`next lint`): **PASSED** (0 errors; only pre-existing `<img>` and `exhaustive-deps` warnings)

## 2. Production Build
- `npm run build` (`next build`): **PASSED** (compiled successfully, all static & dynamic routes generated cleanly)

## 3. Unit & Integration Tests (`npx vitest run`)
- **2 test files, 11/11 tests PASSED**:
  - `tests/unit/pricing-and-checkout.test.ts` (7/7 passed):
    - Canonical CHF/EUR unit prices for all 5 core products
    - 25% pre-order launch discount 2-decimal rounding
    - CH (>= CHF 75) & EU (>= EUR 50) free shipping rules
    - Stack volume tiers (10% at 2 units, 15% at 3+ units)
    - Server checkout rejection of client-supplied `price` and unrecognized `discountAmount`
    - `SWISS` coupon 10% consistency
    - Exact cent parity between `buildValidatedCheckoutTotals()` and `buildStripeLineItems()` across all 5 products in CHF and EUR
  - `tests/unit/calculators-and-preorder.test.ts` (4/4 passed):
    - All 10 fitness calculator formulas for standard inputs
    - Boundary & invalid inputs (`0`, `waist <= neck`, `reps >= 37`, `rate <= 0`) never return `NaN` or `Infinity`
    - Batch 01 pre-order countdown active (`Europe/Zurich`) and expired state handling

## 4. Playwright E2E Suite (`npx playwright test --reporter=list`)
Executed against `npm run start` (`http://127.0.0.1:3000`) using Google Chrome:
- **7/7 tests PASSED (37.7s)**:
  1. `all core routes return 200 without runtime page errors` (28 routes across FR/EN/DE/IT/ES/PT, products, legal pages, tools) — **PASSED** (0 page errors, 0 hydration errors)
  2. `Batch 01 countdown is active and not stuck at all zeros` — **PASSED**
  3. `English terms page renders English content even with NEXT_LOCALE=fr cookie` — **PASSED**
  4. `French product page renders French descriptions and no duplicate collagen category` — **PASSED**
  5. `Add to cart, Cart Drawer, and Build Your Stack work end-to-end` — **PASSED**
  6. `Protected admin APIs reject unauthenticated requests with 401` (tested 6 admin endpoints including `?secret=UFOLabzAdmin2026!`) — **PASSED**
  7. `No horizontal overflow across all required mobile & desktop viewports` (320px, 375px, 390px, 430px, 768px, 1024px, 1440px, 1920px) — **PASSED**

## 5. Items Not Executable in Local Sandbox
- Live Stripe sandbox payment UI & webhook tunnel delivery (`STRIPE_WEBHOOK_SECRET` must be configured in Vercel/Stripe Dashboard and verified on staging preview).
- Real-user Core Web Vitals (CrUX) and multi-browser Firefox/WebKit automated runs (only system Chrome was used in this environment).
