# UFO LABZ — Security Audit Report (OWASP-Oriented)

**Branch:** `fix/ufolabz-production-stability`  
**Audit Date:** 2026-12-02  
**Scope:** API routes, authentication, authorization, payment integrity, HTTP headers, client bundles, and webhook verification.

## 1. Critical Findings & Remediations

| ID | Severity | Vulnerability | Affected Files | Remediation | Verification |
|---|---|---|---|---|---|
| SEC-01 | **P0 Critical** | Unauthenticated Admin APIs (`/api/admin/orders` GET/PATCH, `/api/admin/customers` GET, `/api/admin/affiliates` GET/POST) allowed any anonymous caller to dump all customer PII, orders, affiliate payouts, and mutate order/affiliate state. | `app/api/admin/orders/route.ts`, `app/api/admin/customers/route.ts`, `app/api/admin/affiliates/route.ts`, `lib/auth/admin.ts` | Created `verifyAdminRequest()` checking Supabase Auth session + `profiles.role in ['admin', 'super_admin']` (or configured `ADMIN_API_SECRET`/`CRON_SECRET` env var). Applied to all admin routes. | Playwright API test confirms HTTP `401` on unauthenticated requests. |
| SEC-02 | **P0 Critical** | Hardcoded admin backdoor secret (`'UFOLabzAdmin2026!'`) embedded in server routes AND in client-side `app/admin/page.tsx` JS bundle + `lib/mail/auth.ts` master password fallback. | `app/admin/page.tsx`, `lib/mail/auth.ts`, `app/api/admin/{create-tool-leads,delete-product,force-create-admin,promote-user,run-migration,orders/[id]/label}/route.ts`, `app/api/cron/email-automations/route.ts` | Removed `'UFOLabzAdmin2026!'` from all client and server files. Admin dashboard uses authenticated Supabase session cookies; mail dashboard uses `MAIL_DASHBOARD_PASSWORD` env var only. | `grep` confirms 0 occurrences in `app/` and `lib/`; Playwright confirms `401` even when `?secret=UFOLabzAdmin2026!` is passed. |
| SEC-03 | **P0 Critical** | Client-side discount manipulation in `lib/checkout/amounts.ts`: unrecognized coupon codes fell back to trusting `requestedDiscountAmount` from request body. | `lib/checkout/amounts.ts` | Removed `requestedDiscountAmount` fallback; unrecognized coupons return `0`. Restricted `UFO99`/`ALIEN99` test codes to `NODE_ENV !== 'production'`. | Vitest unit test confirms `HACKED_COUPON` + `discountAmount: 9999` yields `0` coupon discount. |
| SEC-04 | **P0 Critical** | Stripe Session Replay & Missing Webhook: `/api/checkout/complete` checked idempotency only by `order_number`, allowing one Stripe `session_id` to be replayed with a different `order_number`. No `/api/webhooks/stripe` handler existed. | `lib/checkout/complete-order.ts`, `app/api/checkout/complete/route.ts`, `app/api/checkout/session/route.ts`, `app/api/webhooks/stripe/route.ts` | Bound `session.metadata.order_number === orderNumber`, added idempotency lookup on `stripe_payment_intent_id`, and implemented `/api/webhooks/stripe` with `stripe.webhooks.constructEvent` signature verification. | Verified in `tsc`, `next build`, and unit tests. |
| SEC-05 | **P1 High** | Missing HSTS header in `next.config.js`. | `next.config.js` | Added `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` alongside existing `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. | Verified in `next.config.js` and build. |

## 2. Residual Risks & Operational Requirements
- Ensure `STRIPE_WEBHOOK_SECRET` is configured in Vercel production environment variables and pointed to `https://ufolabz.com/api/webhooks/stripe` for events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, and `charge.refunded`.
- Ensure `MAIL_DASHBOARD_PASSWORD` and `MAIL_SESSION_SECRET` are set in Vercel production before deploying so `mail.ufolabz.com` remains accessible without the removed fallback password.
- Rotate any previously exposed admin credentials or keys if they were ever shared externally.
