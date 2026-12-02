import { test, expect } from '@playwright/test'
import fs from 'fs'
import path from 'path'

const LOCALE_PREFIXES = ['', '/en', '/de', '/it', '/es', '/pt']

const PRODUCT_SLUGS = [
  'astro-creatine',
  'amino-fuel-mango',
  'amino-fuel-blue-raspberry',
  'blast-pre-workout-energy',
  'blast-pre-workout-blue',
  'astro-collagen-peptide',
  'magnesium',
]

const CORE_ROUTES = [
  '/products',
  '/build-your-stack',
  '/tools',
  '/pages/about',
  '/pages/affiliate',
  '/affiliate',
  '/search',
]

const SCREENSHOT_DIR = path.join(process.cwd(), 'docs', 'audit', 'screenshots')

test.describe('UFO LABZ Complete Image & Visual Asset Integrity', () => {
  test('all storefront routes across 6 languages have 0 broken images and 0 4xx/5xx image requests', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const brokenImages: Array<{ route: string; src: string; reason: string }> = []
    const failedImageRequests: Array<{ route: string; url: string; status: number }> = []
    let currentRoute = '/'

    page.on('response', (res) => {
      const reqType = res.request().resourceType()
      const url = res.url()
      if (reqType === 'image' || /\.(png|jpe?g|webp|avif|svg|ico)(\?|$)/i.test(url)) {
        if (res.status() >= 400) {
          failedImageRequests.push({ route: currentRoute, url, status: res.status() })
        }
      }
    })

    const routesToCheck: string[] = [
      ...LOCALE_PREFIXES.map((p) => p || '/'),
      ...CORE_ROUTES,
      '/en/products',
      '/de/products',
      '/it/products',
      '/es/products',
      '/pt/products',
      '/en/build-your-stack',
      ...PRODUCT_SLUGS.map((s) => `/products/${s}`),
      '/en/products/astro-creatine',
      '/en/tools/creatine-calculator',
    ]

    for (const route of routesToCheck) {
      currentRoute = route
      await page.goto(route, { waitUntil: 'networkidle' })

      // Scroll down to trigger any lazy-loaded images and wait for decode
      await page.evaluate(async () => {
        window.scrollTo(0, document.body.scrollHeight / 2)
        await new Promise((r) => setTimeout(r, 200))
        window.scrollTo(0, document.body.scrollHeight)
        await new Promise((r) => setTimeout(r, 200))
        window.scrollTo(0, 0)
        await Promise.all(
          Array.from(document.querySelectorAll('img')).map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener('load', res, { once: true })
                  img.addEventListener('error', res, { once: true })
                  setTimeout(res, 5000)
                })
          )
        )
      })

      const imgs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img')).map((img) => ({
          src: img.currentSrc || img.getAttribute('src') || '',
          alt: img.getAttribute('alt') || '',
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        }))
      })

      for (const img of imgs) {
        if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
          brokenImages.push({
            route,
            src: img.src,
            reason: `complete=${img.complete}, naturalWidth=${img.naturalWidth}, naturalHeight=${img.naturalHeight}`,
          })
        }
      }
    }

    expect(failedImageRequests, 'Failed image HTTP requests').toEqual([])
    expect(brokenImages, 'Broken <img> elements').toEqual([])
  })

  test('product flavor switching updates container image accurately', async ({ page }) => {
    await page.goto('/en/products', { waitUntil: 'networkidle' })
    // Click Blue Raspberry flavor on Amino Fuel card
    const blueBtn = page.locator('button', { hasText: /Blue Raspberry/i }).first()
    await blueBtn.click()
    await page.waitForTimeout(400)
    const imgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img')).map((i) => i.currentSrc || i.src)
    )
    expect(imgs.some((src) => src.includes('amino-fuel-blue-raspberry'))).toBe(true)
  })

  test('capture desktop (1440px), tablet (768px), and mobile (390px) verification screenshots', async ({
    page,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
    const targets = [
      { name: 'home-en', path: '/en' },
      { name: 'products-fr', path: '/products' },
      { name: 'build-your-stack-en', path: '/en/build-your-stack' },
      { name: 'product-creatine-fr', path: '/products/astro-creatine' },
    ]
    const viewports = [
      { label: 'desktop-1440', width: 1440, height: 900 },
      { label: 'tablet-768', width: 768, height: 1024 },
      { label: 'mobile-390', width: 390, height: 844 },
    ]

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      for (const t of targets) {
        await page.goto(t.path, { waitUntil: 'networkidle' })
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${t.name}-${vp.label}.png`),
          fullPage: false,
        })
      }
    }
  })
})
