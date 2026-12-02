# UFO LABZ — Rollback Plan

## 1. Instant Vercel Deployment Rollback
1. Open Vercel Dashboard -> Project `ufo` -> **Deployments**.
2. Locate the previous known-good production deployment (commit `cf6d846` on `main`).
3. Click **... -> Instant Rollback** (takes < 10 seconds, zero rebuild required).

## 2. Git Branch Rollback
If reverting a merged commit on `main`:
```bash
git checkout main
git revert <merge-commit-sha>
git push origin main
```

## 3. Database Migration Rollback
`supabase/migrations/20261202_localize_products_and_dedupe_categories.sql` is non-destructive and reversible:
```sql
UPDATE public.categories SET is_active = true WHERE slug = 'marin-collagen';
DROP INDEX IF EXISTS public.idx_orders_unique_stripe_payment_intent;
DROP INDEX IF EXISTS public.idx_orders_profile_created;
```
