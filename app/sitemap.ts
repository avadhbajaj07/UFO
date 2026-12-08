import { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'
import { isExcludedPublicProductSlug } from '@/lib/products/catalog'
import { CATEGORY_SEO, SITE_URL } from '@/lib/seo/catalog'
import { toolsSitemapEntries } from '@/lib/tools/sitemap-entries'
import { LOCALES, DEFAULT_LOCALE } from '@/lib/i18n/config'

function buildLocaleAlternates(path: string) {
  const cleanPath = path === '/' ? '' : path
  const languages: Record<string, string> = {}
  for (const loc of LOCALES) {
    languages[loc] = loc === DEFAULT_LOCALE ? `${SITE_URL}${cleanPath || '/'}` : `${SITE_URL}/${loc}${cleanPath}`
  }
  languages['x-default'] = `${SITE_URL}${cleanPath || '/'}`
  return { languages }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL

  // Fetch all active products
  const supabase = createClient()
  const { data: products } = await supabase
    .from('products')
    .select('slug, updated_at')
    .eq('status', 'active')

  const productUrls = (products as any[] ?? [])
    .filter((product) => !isExcludedPublicProductSlug(product.slug))
    .map((product) => {
      const path = `/products/${product.slug}`
      return {
        url: `${baseUrl}${path}`,
        lastModified: product.updated_at ? new Date(product.updated_at) : new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
        alternates: buildLocaleAlternates(path),
      }
    })

  const categoryUrls = Object.keys(CATEGORY_SEO)
    .filter((slug) => slug !== 'marin-collagen')
    .map((slug) => {
      const path = `/products/category/${slug}`
      return {
        url: `${baseUrl}${path}`,
        changeFrequency: 'weekly' as const,
        priority: 0.75,
        alternates: buildLocaleAlternates(path),
      }
    })

  const staticPages = [
    '',
    '/build-your-stack',
    '/products',
    '/pages/about',
    '/pages/shipping',
    '/pages/faq',
    '/pages/contact',
    '/pages/affiliate',
    '/pages/privacy',
    '/pages/terms',
    '/pages/refund',
    '/pages/pre-order',
    '/pages/legal-notice',
  ].map((route) => ({
    url: `${baseUrl}${route || '/'}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1.0 : route === '/build-your-stack' ? 0.9 : 0.6,
    alternates: buildLocaleAlternates(route || '/'),
  }))

  return [...staticPages, ...categoryUrls, ...productUrls, ...toolsSitemapEntries()]
}
