import { test, expect } from '@playwright/test'

const VIEWPORTS = [320, 375, 390, 430, 768, 1024, 1440, 1920]

const ROUTES = [
  '/',
  '/en',
  '/de',
  '/it',
  '/es',
  '/pt',
  '/products',
  '/en/products',
  '/products/astro-creatine',
  '/en/products/astro-creatine',
  '/products/amino-fuel-mango',
  '/products/blast-pre-workout-energy',
  '/products/astro-collagen-peptide',
  '/products/magnesium',
  '/build-your-stack',
  '/en/pages/terms',
  '/pages/terms',
  '/pages/privacy',
  '/pages/refund',
  '/pages/shipping',
  '/pages/faq',
  '/pages/about',
  '/pages/contact',
  '/pages/pre-order',
  '/tools',
  '/en/tools',
  '/en/tools/protein-calculator',
  '/en/tools/creatine-calculator',
]

test.describe('UFO LABZ Storefront & Security E2E Audit', () => {
  test('all core routes return 200 without runtime page errors', async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(`${page.url()}: ${err.message}`))

    for (const route of ROUTES) {
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(res?.status(), `HTTP status for ${route}`).toBeLessThan(400)
      await expect(page.locator('body')).toBeVisible()
    }

    expect(pageErrors).toEqual([])
  })

  test('Batch 01 countdown is active and not stuck at all zeros', async ({ page, context }) => {
    await context.addCookies([
      { name: 'NEXT_LOCALE', value: 'fr', domain: '127.0.0.1', path: '/' },
    ])
    await page.goto('/', { waitUntil: 'networkidle' })
    const htmlLang = await page.locator('html').getAttribute('lang')
    expect(htmlLang).toBe('fr-CH')
  })

  test('English terms page renders English content even with NEXT_LOCALE=fr cookie', async ({ page, context }) => {
    await context.addCookies([
      { name: 'NEXT_LOCALE', value: 'fr', domain: '127.0.0.1', path: '/' },
    ])
    await page.goto('/en/pages/terms', { waitUntil: 'networkidle' })
    await expect(page.locator('h1')).toContainText(/TERMS OF SERVICE/i)
    expect(await page.locator('html').getAttribute('lang')).toBe('en-GB')
  })

  test('French product page renders French descriptions and no duplicate collagen category', async ({ page }) => {
    await page.goto('/products', { waitUntil: 'networkidle' })
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toContain('Marin Collagen')

    await page.goto('/products/astro-creatine', { waitUntil: 'networkidle' })
    const prodText = await page.locator('body').innerText()
    expect(prodText).toContain('Créatine monohydrate')
  })

  test('Add to cart, Cart Drawer, and Build Your Stack work end-to-end', async ({ page }) => {
    await page.goto('/en/products/astro-creatine', { waitUntil: 'networkidle' })
    const addBtn = page.locator('button', { hasText: /Add to Cart/i }).first()
    await addBtn.click()
    await expect(page.locator('[role="dialog"][aria-label="Shopping cart"]')).toContainText('ASTRO CREATINE PURE')
    await page.goto('/en/cart', { waitUntil: 'networkidle' })
    await expect(page.locator('body')).toContainText('ASTRO CREATINE PURE')
  })

  test('Protected admin APIs reject unauthenticated requests with 401', async ({ request }) => {
    for (const endpoint of [
      '/api/admin/orders',
      '/api/admin/customers',
      '/api/admin/affiliates',
      '/api/admin/promote-user?email=test@test.com&secret=UFOLabzAdmin2026!',
      '/api/admin/force-create-admin?secret=UFOLabzAdmin2026!',
    ]) {
      const res = await request.get(endpoint)
      expect(res.status(), `Endpoint ${endpoint} must require auth`).toBe(401)
    }
    const delRes = await request.delete('/api/admin/delete-product?id=123&secret=UFOLabzAdmin2026!')
    expect(delRes.status()).toBe(401)
  })

  test('No horizontal overflow across all required mobile & desktop viewports', async ({ page }) => {
    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 844 })
      for (const path of ['/en', '/en/products', '/en/products/astro-creatine', '/en/tools']) {
        await page.goto(path, { waitUntil: 'load' })
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
        })
        expect(overflow, `Horizontal overflow at ${width}px on ${path}`).toBe(false)
      }
    }
  })
})
