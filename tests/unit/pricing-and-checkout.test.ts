import { describe, it, expect } from 'vitest'
import {
  CORE_PRODUCTS_PRICING,
  getCanonicalUnitPrice,
  getPreorderLaunchPrice,
  calculateShippingFee,
} from '@/lib/config/pricing'
import { calculateStackDiscount } from '@/lib/config/stack'
import {
  buildValidatedCheckoutTotals,
  buildStripeLineItems,
  toStripeAmount,
} from '@/lib/checkout/amounts'

describe('Pricing & Shipping Rules', () => {
  it('returns canonical CHF and EUR prices for all 5 core products', () => {
    expect(getCanonicalUnitPrice('astro-creatine', 'CHF')).toBe(29.9)
    expect(getCanonicalUnitPrice('astro-creatine', 'EUR')).toBe(32.49)
    expect(getCanonicalUnitPrice('amino-fuel-mango', 'CHF')).toBe(39.9)
    expect(getCanonicalUnitPrice('blast-pre-workout-energy', 'CHF')).toBe(39.9)
    expect(getCanonicalUnitPrice('astro-collagen-peptide', 'CHF')).toBe(39.9)
    expect(getCanonicalUnitPrice('magnesium', 'CHF')).toBe(34.9)
  })

  it('computes 25% pre-order launch discount rounded to 2 decimal places', () => {
    expect(getPreorderLaunchPrice('astro-creatine', 'CHF')).toBe(22.42)
    expect(getPreorderLaunchPrice('amino-fuel-mango', 'CHF')).toBe(29.92)
    expect(getPreorderLaunchPrice('magnesium', 'CHF')).toBe(26.17)
  })

  it('enforces CH free shipping >= CHF 75 and EU free shipping >= EUR 50', () => {
    expect(calculateShippingFee({ deliveryMethod: 'shipping', country: 'CH', subtotal: 74.99, currency: 'CHF' })).toBe(9.99)
    expect(calculateShippingFee({ deliveryMethod: 'shipping', country: 'CH', subtotal: 75.0, currency: 'CHF' })).toBe(0)
    expect(calculateShippingFee({ deliveryMethod: 'shipping', country: 'FR', subtotal: 49.99, currency: 'EUR' })).toBe(9.99)
    expect(calculateShippingFee({ deliveryMethod: 'shipping', country: 'FR', subtotal: 50.0, currency: 'EUR' })).toBe(0)
  })

  it('applies stack volume tiers: 10% for 2 units, 15% for 3+ units', () => {
    const one = calculateStackDiscount([{ slug: 'astro-creatine', quantity: 1 }], 'CHF')
    expect(one.discountPercent).toBe(0)

    const two = calculateStackDiscount(
      [
        { slug: 'astro-creatine', quantity: 1 },
        { slug: 'amino-fuel-mango', quantity: 1 },
      ],
      'CHF'
    )
    expect(two.discountPercent).toBe(10)
    expect(two.discountAmount).toBe(6.98) // 10% of (29.90 + 39.90 = 69.80)

    const three = calculateStackDiscount(
      [
        { slug: 'astro-creatine', quantity: 1 },
        { slug: 'amino-fuel-mango', quantity: 1 },
        { slug: 'blast-pre-workout-energy', quantity: 1 },
      ],
      'CHF'
    )
    expect(three.discountPercent).toBe(15)
    expect(three.discountAmount).toBe(16.46) // 15% of 109.70
  })
})

describe('Server Checkout Totals & Security', () => {
  it('ignores client-supplied price and discountAmount for unrecognized coupon codes', async () => {
    const totals = await buildValidatedCheckoutTotals(null, {
      items: [{ variantId: 'v1', slug: 'astro-creatine', price: 0.01, quantity: 1 }],
      currency: 'CHF',
      country: 'CH',
      couponCode: 'HACKED_COUPON',
      discountAmount: 9999,
    })

    expect(totals.validatedSubtotal).toBe(29.9)
    expect(totals.couponDiscountAmount).toBe(0)
    expect(totals.preorderDiscountAmount).toBe(7.48)
    expect(totals.shippingAmount).toBe(9.99)
    expect(totals.total).toBe(32.41)
  })

  it('applies SWISS coupon at 10% (not 90%) consistent with validate API', async () => {
    const totals = await buildValidatedCheckoutTotals(null, {
      items: [{ variantId: 'v1', slug: 'astro-creatine', quantity: 1 }],
      currency: 'CHF',
      country: 'CH',
      couponCode: 'SWISS',
    })
    const afterLaunch = 29.9 - 7.48 // 22.42
    expect(totals.couponDiscountAmount).toBe(Math.round(afterLaunch * 0.1 * 100) / 100)
  })

  it('matches Stripe line items minus discount to exact cent total across all products', async () => {
    for (const def of Object.values(CORE_PRODUCTS_PRICING)) {
      for (const currency of ['CHF', 'EUR'] as const) {
        const totals = await buildValidatedCheckoutTotals(null, {
          items: [{ variantId: 'v1', slug: def.slugs[0], quantity: 2 }],
          currency,
          country: currency === 'CHF' ? 'CH' : 'DE',
          carbonOffset: true,
        })
        const lineItems = buildStripeLineItems(totals)
        const stripeGrossCents = lineItems.reduce(
          (sum, li) => sum + (li.price_data?.unit_amount || 0) * (li.quantity || 1),
          0
        )
        const stripeNetCents = stripeGrossCents - toStripeAmount(totals.discountAmount)
        expect(stripeNetCents).toBe(toStripeAmount(totals.total))
      }
    }
  })
})
