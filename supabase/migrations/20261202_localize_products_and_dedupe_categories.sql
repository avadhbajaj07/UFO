-- Safe, idempotent migration to:
-- 1. Deactivate duplicate empty category 'marin-collagen' (canonical slug is 'marine-collagen')
-- 2. Add unique index on orders.stripe_payment_intent_id (partial, where not null) to prevent duplicate payment orders at DB level
-- 3. Add index on orders.created_at and orders.profile_id for faster order lookup

UPDATE public.categories
SET is_active = false
WHERE slug = 'marin-collagen'
  AND NOT EXISTS (
    SELECT 1 FROM public.products p WHERE p.category_id = public.categories.id AND p.status = 'active'
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_unique_stripe_payment_intent
  ON public.orders (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_profile_created
  ON public.orders (profile_id, created_at DESC);
