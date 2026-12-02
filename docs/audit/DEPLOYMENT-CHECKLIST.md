# UFO LABZ — Deployment Checklist

**Target Branch:** `fix/ufolabz-production-stability` -> `main` (only after user review & approval)

## 1. Pre-Deployment Environment Variables (Vercel Production)
Verify the following environment variables are set in Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL=https://ufolabz.com`
- `STRIPE_SECRET_KEY` (`sk_live_...`)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_live_...`)
- `STRIPE_WEBHOOK_SECRET` (`whsec_...` for `https://ufolabz.com/api/webhooks/stripe`)
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `ADMIN_NOTIFICATION_EMAIL`
- `MAIL_DASHBOARD_PASSWORD` & `MAIL_SESSION_SECRET` (required for `mail.ufolabz.com` after removing hardcoded fallback password)
- `CRON_SECRET` (for `/api/cron/email-automations`)
- `ADMIN_API_SECRET` (optional, only if calling admin endpoints via CLI/scripts)
- `NEXT_PUBLIC_PREORDER_MODE=true`
- `NEXT_PUBLIC_PREORDER_DEADLINE=2026-12-07T23:59:59+01:00` (update if Batch 01 deadline is extended)

## 2. Database Migration (Approval Required Before Running on Production)
- Review and apply `supabase/migrations/20261202_localize_products_and_dedupe_categories.sql` in Supabase SQL Editor:
  - Deactivates duplicate empty `marin-collagen` category.
  - Adds unique partial index `idx_orders_unique_stripe_payment_intent` on `orders(stripe_payment_intent_id)`.
  - Adds `idx_orders_profile_created` index.

## 3. Stripe Webhook Configuration
- In Stripe Dashboard -> Developers -> Webhooks, ensure endpoint `https://ufolabz.com/api/webhooks/stripe` is enabled for:
  - `checkout.session.completed`
  - `checkout.session.async_payment_succeeded`
  - `checkout.session.expired`
  - `charge.refunded`

## 4. Verification Gates
- `npx vitest run` passes
- `npx tsc --noEmit` passes
- `npm run lint` passes (0 errors)
- `npm run build` passes
- `npx playwright test` passes
