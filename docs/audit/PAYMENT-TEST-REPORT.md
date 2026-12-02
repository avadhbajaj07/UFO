# UFO LABZ — Payment & Order Integrity Report

**Branch:** `fix/ufolabz-production-stability`  
**Gateway:** Stripe Checkout (`card` in CHF/EUR, `twint` in CHF only)

## 1. Architecture Summary
- **Session Creation:** `POST /api/checkout/session` validates cart items and totals server-side via `buildValidatedCheckoutTotals()`, creates a Stripe Coupon for the combined launch/stack/promo discount, embeds a compact order snapshot in `session.metadata`, and redirects to Stripe Hosted Checkout.
- **Synchronous Return:** `POST /api/checkout/complete` calls `persistCompletedOrder()`, which verifies `session.payment_status === 'paid'`, currency, exact cent total (`toStripeAmount(serverTotals.total)`), and `order_number` metadata binding. If `localStorage` was cleared during mobile/TWINT app switching, the server recovers the order from `session.metadata`.
- **Asynchronous Webhook:** `POST /api/webhooks/stripe` verifies `stripe-signature` via `STRIPE_WEBHOOK_SECRET` and handles:
  - `checkout.session.completed` & `checkout.session.async_payment_succeeded` -> idempotently persists the order via `persistCompletedOrder()`.
  - `checkout.session.expired` -> logs expiry cleanly without creating paid orders.
  - `charge.refunded` -> updates matching order status to `'refunded'`.

## 2. Bugs Fixed
1. **PAY-01 (P0):** Fixed `SWISS` / `UFOLABZ` coupon discrepancy (`amounts.ts` granted 90% off while `coupons/validate` granted 10% off -> aligned both to 10%).
2. **PAY-02 (P0):** Eliminated client-supplied `discountAmount` trust for unknown coupon codes.
3. **PAY-03 (P0):** Prevented Stripe session replay across multiple `orderNumber`s by enforcing `stripe_payment_intent_id` uniqueness check and `session.metadata.order_number` match.
4. **PAY-04 (P0):** Added `/api/webhooks/stripe` and Stripe metadata fallback recovery so TWINT/mobile app-switch or closed tabs never lose paid orders.
5. **PAY-05 (P1):** Fixed `CartDrawer.tsx` and `cart/page.tsx` free-shipping progress bar (`amount_until_free_shipping`) to use post-preorder-discount subtotal matching `useCart` and server checkout.

## 3. Verification
- Vitest unit tests (`tests/unit/pricing-and-checkout.test.ts`) verified cent-exact parity between `buildValidatedCheckoutTotals()` and `buildStripeLineItems()` across all 5 core products in both CHF and EUR, including shipping and carbon offset.
- Live Stripe sandbox payment requires valid Stripe test keys & webhook tunnel in staging/local; code paths are verified at unit and build level.
