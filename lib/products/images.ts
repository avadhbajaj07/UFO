/**
 * Centralized Product Image Registry for UFO LABZ
 * Single source of truth for canonical product container images (local + Supabase CDN).
 */

const SUPABASE_PRODUCT_IMAGES_BASE =
  'https://qhwbmniqplygipszkhcb.supabase.co/storage/v1/object/public/product-images'

export interface ProductImageAsset {
  localPath: string
  cdnUrl: string
}

export const PRODUCT_IMAGE_MAP: Record<string, ProductImageAsset> = {
  'astro-creatine': {
    localPath: '/images/products/astro-creatine.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/astro-creatine.png`,
  },
  'amino-fuel-mango': {
    localPath: '/images/products/amino-fuel-mango.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/amino-fuel-mango.png`,
  },
  'amino-fuel-blue-raspberry': {
    localPath: '/images/products/amino-fuel-blue-raspberry.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/amino-fuel-blue-raspberry.png`,
  },
  'amino-fuel-blue': {
    localPath: '/images/products/amino-fuel-blue-raspberry.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/amino-fuel-blue-raspberry.png`,
  },
  'blast-pre-workout-energy': {
    localPath: '/images/products/blast-pre-workout-energy.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/blast-pre-workout-energy.png`,
  },
  'blast-pre-workout-blue': {
    localPath: '/images/products/blast-pre-workout-blue.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/blast-pre-workout-blue.png`,
  },
  'astro-collagen-peptide': {
    localPath: '/images/products/nova-marine-collagen.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/nova-marine-collagen.png`,
  },
  'astro-collagen': {
    localPath: '/images/products/nova-marine-collagen.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/nova-marine-collagen.png`,
  },
  magnesium: {
    localPath: '/images/products/magnesium.webp',
    cdnUrl: `${SUPABASE_PRODUCT_IMAGES_BASE}/magnesium.png`,
  },
}

export function getCanonicalProductImage(
  slug?: string | null,
  preferCdn: boolean = false
): string | null {
  if (!slug) return null
  const key = slug.toLowerCase().trim()
  const asset = PRODUCT_IMAGE_MAP[key]
  if (!asset) return null
  return preferCdn ? asset.cdnUrl : asset.localPath
}
