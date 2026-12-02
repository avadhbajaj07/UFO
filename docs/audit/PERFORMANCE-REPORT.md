# UFO LABZ — Performance & Core Web Vitals Report

**Branch:** `fix/ufolabz-production-stability`  
**Build Tool:** Next.js 14.2.35 Production Build

## 1. Measured Build Bundle Metrics (`next build`)
- **First Load JS shared by all:** `87.4 kB`
  - `chunks/2117-2442d120e2788e4f.js`: `31.7 kB`
  - `chunks/fd9d1056-e94110002bdf8569.js`: `53.7 kB`
  - Other shared chunks: `1.96 kB`
- **Middleware:** `83.3 kB`
- **Key Route Sizes (Route + First Load JS):**
  - `/` (Homepage): `8.67 kB` / `234 kB`
  - `/products`: `168 B` / `237 kB`
  - `/products/[slug]`: `18 kB` / `250 kB`
  - `/build-your-stack`: `9.79 kB` / `235 kB`
  - `/cart`: `6.09 kB` / `225 kB`
  - `/checkout`: `10.1 kB` / `236 kB`
  - `/[locale]/tools/[slug]`: `44.3 kB` / `140 kB`

## 2. Optimizations & Findings
1. **Hydration Recovery Fixed (`Navbar.tsx`):**
   - Eliminated React `#418` / `#423` hydration errors on `/en`, `/de`, `/it`, `/es`, `/pt` caused by `usePathname()` mismatch between SSR rewrite and client URL. Eliminating full-tree client re-hydration directly improves INP and TBT on all localized routes.
2. **Reduced Motion & Animation Cleanup (`alien-fx.ts`):**
   - Verified `prefersReducedMotion()` guard and `window.setTimeout` cleanup.
3. **Recommendations for Next Optimization Pass (Not Modified to Preserve Visual Design):**
   - Hero background video (`hero-spaceship_brchkj.mp4` from Cloudinary) and `<img>` tags flagged by `@next/next/no-img-element` (`HeroSection.tsx`, `Navbar.tsx`, `Footer.tsx`) can be converted to `next/image` with `priority` on the hero emblem to further improve LCP.
   - Real-user Core Web Vitals (CrUX) and live Lighthouse scores on `ufolabz.com` were not run in this local sandbox; laboratory E2E verification was performed against `next start` on `127.0.0.1:3000`.
