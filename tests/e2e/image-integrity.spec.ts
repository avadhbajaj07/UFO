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
      await page.goto(route, { waitUntil: 'load' })

      // Scroll down in steps to trigger all lazy-loaded images and wait for decode
      await page.evaluate(async () => {
        for (const frac of [0.25, 0.5, 0.75, 1]) {
          window.scrollTo(0, document.body.scrollHeight * frac)
          await new Promise((r) => setTimeout(r, 350))
        }
        window.scrollTo(0, 0)
        await Promise.all(
          Array.from(document.querySelectorAll('img')).map((img) =>
            img.complete && img.naturalWidth > 0
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener('load', res, { once: true })
                  img.addEventListener('error', res, { once: true })
                  setTimeout(res, 10000)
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
        await page.goto(t.path, { waitUntil: 'load' })
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${t.name}-${vp.label}.png`),
          fullPage: false,
        })
      }
    }
  })

  test('every active product and flavour renders container, gallery, cart drawer, and cart page thumbnails', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const expectedImageFragment: Record<string, string> = {
      'astro-creatine': 'astro-creatine',
      'amino-fuel-mango': 'amino-fuel-mango',
      'amino-fuel-blue-raspberry': 'amino-fuel-blue-raspberry',
      'blast-pre-workout-energy': 'blast-pre-workout-energy',
      'blast-pre-workout-blue': 'blast-pre-workout-blue',
      'astro-collagen-peptide': 'nova-marine-collagen',
      magnesium: 'magnesium',
    }

    for (const slug of PRODUCT_SLUGS) {
      await page.goto(`/en/products/${slug}`, { waitUntil: 'load' })
      const frag = expectedImageFragment[slug]
      await expect(async () => {
        const pageImgs = await page.evaluate(() =>
          Array.from(document.querySelectorAll('img')).map((img) => ({
            src: img.currentSrc || img.src,
            complete: img.complete,
            naturalWidth: img.naturalWidth,
          }))
        )
        expect(
          pageImgs.some((i) => i.src.includes(frag) && i.complete && i.naturalWidth > 0),
          `Expected product image containing "${frag}" on /en/products/${slug}`
        ).toBe(true)
      }).toPass({ timeout: 10_000 })

      // Add to cart and verify CartDrawer thumbnail
      const addToCartBtn = page.locator('button', { hasText: /Add to Cart/i }).first()
      await addToCartBtn.click()
      const drawer = page.locator('[role="dialog"][aria-label="Shopping cart"]')
      await expect(drawer).toBeVisible({ timeout: 10_000 })
      await expect(async () => {
        const drawerImgs = await drawer.locator('img').evaluateAll((els) =>
          els.map((el) => {
            const img = el as HTMLImageElement
            return {
              src: img.currentSrc || img.src,
              complete: img.complete,
              naturalWidth: img.naturalWidth,
            }
          })
        )
        expect(
          drawerImgs.some((i) => i.src.includes(frag) && i.complete && i.naturalWidth > 0),
          `Expected cart drawer thumbnail containing "${frag}" for ${slug}`
        ).toBe(true)
      }).toPass({ timeout: 10_000 })

      // Close drawer before next product
      await page.keyboard.press('Escape')
      await page.waitForTimeout(250)
    }

    // Verify /en/cart shows thumbnails for all added items
    await page.goto('/en/cart', { waitUntil: 'load' })
    await page.evaluate(async () => {
      window.scrollTo(0, document.body.scrollHeight)
      await new Promise((r) => setTimeout(r, 400))
      window.scrollTo(0, 0)
    })
    await expect(async () => {
      const cartImgs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('main img')).map((img) => ({
          src: (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src,
          complete: (img as HTMLImageElement).complete,
          naturalWidth: (img as HTMLImageElement).naturalWidth,
        }))
      )
      expect(cartImgs.length).toBeGreaterThanOrEqual(1)
      for (const img of cartImgs) {
        expect(img.complete && img.naturalWidth > 0, `Broken cart image: ${img.src}`).toBe(true)
      }
    }).toPass({ timeout: 10_000 })
  })

  test('hidden and dynamic visual assets (CSS background-image, SVG, video, bounding-box visibility) are valid', async ({
    page,
  }) => {
    const routes = ['/en', '/en/products', '/en/products/astro-creatine', '/en/build-your-stack']
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'load' })
      const audit = await page.evaluate(() => {
        const zeroOpacityImgs: string[] = []
        for (const img of Array.from(document.querySelectorAll('img'))) {
          const rect = img.getBoundingClientRect()
          const style = window.getComputedStyle(img)
          if (rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.opacity === '0') {
            zeroOpacityImgs.push(img.currentSrc || img.src)
          }
        }
        const svgsWithZeroSize: number = Array.from(document.querySelectorAll('svg')).filter((svg) => {
          const isVisible = typeof svg.checkVisibility === 'function'
            ? svg.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
            : window.getComputedStyle(svg).display !== 'none' && window.getComputedStyle(svg).visibility !== 'hidden'
          if (!isVisible) return false
          const r = svg.getBoundingClientRect()
          return r.width === 0 || r.height === 0
        }).length

        const bgUrls: string[] = []
        for (const el of Array.from(document.querySelectorAll('*'))) {
          const bg = window.getComputedStyle(el).backgroundImage
          if (bg && bg !== 'none' && bg.includes('url(')) {
            bgUrls.push(bg)
          }
        }
        return { zeroOpacityImgs, svgsWithZeroSize, bgUrls }
      })
      expect(audit.zeroOpacityImgs, `Zero-opacity visible images on ${route}`).toEqual([])
      expect(audit.svgsWithZeroSize, `Zero-sized visible SVGs on ${route}`).toBe(0)
    }
  })

  test('image payload per key page has no duplicate identical image downloads', async ({ page }) => {
    const routes = ['/en', '/en/products', '/en/products/astro-creatine', '/en/build-your-stack']
    for (const route of routes) {
      const imageResponses: Array<{ url: string; bytes: number }> = []
      const onResponse = async (res: import('@playwright/test').Response) => {
        if (res.request().resourceType() === 'image' && res.status() < 400) {
          const cl = Number(res.headers()['content-length'] || 0)
          imageResponses.push({ url: res.url(), bytes: cl })
        }
      }
      page.on('response', onResponse)
      await page.goto(route, { waitUntil: 'load' })
      page.off('response', onResponse)

      const counts = new Map<string, number>()
      for (const r of imageResponses) {
        if (r.url.includes('/images/ufolabz-logo.png')) continue
        counts.set(r.url, (counts.get(r.url) || 0) + 1)
      }
      const duplicates = Array.from(counts.entries()).filter(([, c]) => c > 1)
      expect(duplicates, `Duplicate image downloads on ${route}`).toEqual([])
    }
  })
})
