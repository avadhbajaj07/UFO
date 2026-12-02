import crypto from 'crypto'
import type Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { emailService } from '@/lib/email/email'
import { buildValidatedCheckoutTotals, toStripeAmount, CheckoutItemInput } from '@/lib/checkout/amounts'
import { isStripeConfigured, stripe } from '@/lib/stripe'
import { PREORDER_CONFIG } from '@/lib/config/preorder'
import { LOCALES } from '@/lib/i18n/config'

export interface CompleteOrderInput {
  orderNumber?: string
  email?: string
  fullName?: string
  phone?: string
  shippingAddress?: {
    addressLine1?: string
    addressLine2?: string
    city?: string
    zipCode?: string
    canton?: string
    country?: string
  } | null
  billingAddress?: {
    fullName?: string
    addressLine1?: string
    addressLine2?: string
    city?: string
    zipCode?: string
    canton?: string
  } | null
  shippingMethod?: 'standard' | 'priority'
  deliveryMethod?: 'shipping' | 'pickup_nutrifit'
  currency?: string
  locale?: string
  paymentMethod?: string
  items?: CheckoutItemInput[]
  carbonOffset?: boolean
  couponCode?: string | null
  stripeSessionId?: string
  profileId?: string | null
  referralCookie?: string | null
}

export interface CompleteOrderResult {
  success: boolean
  alreadyProcessed?: boolean
  orderId: string
  orderNumber: string
  status: string
  message: string
}

function safeJsonParse<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export async function persistCompletedOrder(
  input: CompleteOrderInput,
  preverifiedStripeSession?: Stripe.Checkout.Session
): Promise<CompleteOrderResult> {
  const supabaseAdmin = createAdminClient()

  let session: Stripe.Checkout.Session | undefined = preverifiedStripeSession
  const paymentMethod = input.paymentMethod || session?.metadata?.requested_payment_method || 'twint'

  // Retrieve & verify Stripe session if card/twint payment
  if (['twint', 'card'].includes(paymentMethod)) {
    if (!session) {
      if (!input.stripeSessionId) {
        throw Object.assign(new Error('Stripe payment confirmation is required.'), { statusCode: 400 })
      }
      if (!isStripeConfigured()) {
        throw Object.assign(
          new Error('Stripe is not configured. Add STRIPE_SECRET_KEY to the environment.'),
          { statusCode: 500 }
        )
      }
      session = await stripe.checkout.sessions.retrieve(input.stripeSessionId, {
        expand: ['payment_intent', 'payment_intent.latest_charge'],
      })
    }

    if (session.payment_status !== 'paid') {
      throw Object.assign(new Error('Stripe payment has not been completed.'), { statusCode: 400 })
    }
  }

  const meta = session?.metadata || {}
  const orderNumber = input.orderNumber || meta.order_number || ''
  const email = input.email || meta.email || session?.customer_email || session?.customer_details?.email || ''
  const fullName = input.fullName || meta.full_name || session?.customer_details?.name || 'UFO Athlete'
  const phone = input.phone || meta.phone || session?.customer_details?.phone || ''

  const metaItems = safeJsonParse<Array<{ p?: string; v?: string; s?: string; k?: string; q?: number }>>(
    meta.items_json,
    []
  ).map((m) => ({
    productId: m.p,
    variantId: m.v,
    slug: m.s,
    variant: { id: m.v, sku: m.k },
    quantity: m.q || 1,
  }))

  const items = input.items?.length ? input.items : metaItems

  if (!orderNumber || !email || !items.length) {
    throw Object.assign(new Error('Missing required checkout information.'), { statusCode: 400 })
  }

  // Enforce metadata order_number binding to prevent cross-order session replay
  if (meta.order_number && meta.order_number !== orderNumber) {
    throw Object.assign(new Error('Stripe session does not match this order number.'), { statusCode: 400 })
  }

  const paymentIntent = session?.payment_intent as Stripe.PaymentIntent | string | null | undefined
  const stripePaymentIntentId =
    typeof paymentIntent === 'string' ? paymentIntent : paymentIntent?.id || null
  const latestCharge = typeof paymentIntent === 'object' && paymentIntent ? paymentIntent.latest_charge : null
  const stripeChargeId = typeof latestCharge === 'string' ? latestCharge : latestCharge?.id || null

  // 1. Idempotency check by order_number OR stripe_payment_intent_id
  const { data: existingByNumber } = await supabaseAdmin
    .from('orders')
    .select('id, order_number, status')
    .eq('order_number', orderNumber)
    .maybeSingle()

  if (existingByNumber) {
    return {
      success: true,
      alreadyProcessed: true,
      orderId: existingByNumber.id,
      orderNumber: existingByNumber.order_number,
      status: existingByNumber.status,
      message: 'Order already processed.',
    }
  }

  if (stripePaymentIntentId) {
    const { data: existingByPi } = await supabaseAdmin
      .from('orders')
      .select('id, order_number, status')
      .eq('stripe_payment_intent_id', stripePaymentIntentId)
      .maybeSingle()

    if (existingByPi) {
      return {
        success: true,
        alreadyProcessed: true,
        orderId: existingByPi.id,
        orderNumber: existingByPi.order_number,
        status: existingByPi.status,
        message: 'Order already processed for this payment.',
      }
    }
  }

  // 2. Profile resolution (only authenticated session or verified session metadata profile_id)
  let profileId = input.profileId ?? (meta.profile_id || null)
  if (profileId) {
    const { data: profExists } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', profileId)
      .maybeSingle()

    if (!profExists) {
      const { error: profInsertError } = await supabaseAdmin.from('profiles').insert({
        id: profileId,
        email: email || 'customer@ufolabz.com',
        full_name: fullName || 'UFO Athlete',
        role: 'customer',
      })
      if (profInsertError) {
        profileId = null
      }
    }
  }

  // 3. Resolve coupon & affiliate
  const couponCode = input.couponCode ?? (meta.coupon_code || null)
  let couponId: string | null = null
  let orderAffiliateId: string | null = null
  let commissionRate = 0

  if (couponCode) {
    const { data: couponData } = await supabaseAdmin
      .from('coupons')
      .select('id, affiliate_id, uses_count')
      .ilike('code', couponCode.trim())
      .maybeSingle()
    if (couponData) {
      couponId = couponData.id
      if (couponData.affiliate_id) {
        orderAffiliateId = couponData.affiliate_id
        commissionRate = 15
      }
    } else {
      const { data: directAff } = await supabaseAdmin
        .from('affiliates')
        .select('id, commission_rate')
        .ilike('code', couponCode.trim())
        .maybeSingle()
      if (directAff) {
        orderAffiliateId = directAff.id
        commissionRate = Number(directAff.commission_rate || 15)
      }
    }
  }

  const referralCookie = input.referralCookie || meta.referral_code || null
  if (referralCookie && !orderAffiliateId) {
    const { data: affiliateData } = await supabaseAdmin
      .from('affiliates')
      .select('id, commission_rate')
      .ilike('code', referralCookie.trim())
      .maybeSingle()

    if (affiliateData) {
      orderAffiliateId = affiliateData.id
      commissionRate = Number(affiliateData.commission_rate || 15)
    }
  }

  // 4. Server-Side Price & Total Re-Validation
  const metaAddr = safeJsonParse<any>(meta.shipping_address_json, {})
  const shippingAddress = input.shippingAddress || metaAddr
  const normalizedCurrency = ((input.currency || meta.currency || 'CHF').toUpperCase() === 'EUR' ? 'EUR' : 'CHF') as
    | 'CHF'
    | 'EUR'
  const country =
    shippingAddress?.canton ||
    shippingAddress?.country ||
    meta.country ||
    (normalizedCurrency === 'EUR' ? 'FR' : 'CH')
  const shippingMethod = (input.shippingMethod || meta.shipping_method || 'standard') as 'standard' | 'priority'
  const carbonOffset = input.carbonOffset ?? meta.carbon_offset === 'true'

  const serverTotals = await buildValidatedCheckoutTotals(supabaseAdmin, {
    items,
    currency: normalizedCurrency,
    deliveryMethod: 'shipping',
    country,
    shippingMethod,
    couponCode,
    carbonOffset,
  })

  if (session) {
    const expectedStripeCurrency = serverTotals.currency.toLowerCase()
    if (
      session.currency?.toLowerCase() !== expectedStripeCurrency ||
      session.amount_total !== toStripeAmount(serverTotals.total)
    ) {
      throw Object.assign(
        new Error('Stripe payment total or currency does not match this order.'),
        { statusCode: 400 }
      )
    }
  }

  const newOrderId = crypto.randomUUID()
  let internalNote = `Pre-order batch allocation confirmed. Expected dispatch: ${PREORDER_CONFIG.estimatedShipDate}.`
  if (serverTotals.stackDiscountAmount > 0) {
    internalNote += ` [Stack Volume Discount: -${serverTotals.stackDiscountAmount.toFixed(2)} ${serverTotals.currency} (${serverTotals.stackDiscountPercent}%)]`
  }
  if (serverTotals.carbonOffsetAmount > 0) {
    internalNote += ' (Carbon-neutral offset selected)'
  }

  const rawLocale = input.locale || meta.locale || 'fr'
  const safeLocale = (LOCALES as readonly string[]).includes(rawLocale) ? rawLocale : 'fr'

  const orderInsertData: any = {
    id: newOrderId,
    order_number: orderNumber,
    profile_id: profileId,
    guest_email: email,
    status: PREORDER_CONFIG.orderStatus,
    shipping_address: {
      fullName,
      phone,
      addressLine1: shippingAddress?.addressLine1 || '',
      addressLine2: shippingAddress?.addressLine2 || '',
      city: shippingAddress?.city || '',
      zipCode: shippingAddress?.zipCode || '',
      canton: shippingAddress?.canton || '',
    },
    billing_address: input.billingAddress
      ? {
          fullName: input.billingAddress.fullName || fullName,
          addressLine1: input.billingAddress.addressLine1 || '',
          addressLine2: input.billingAddress.addressLine2 || '',
          city: input.billingAddress.city || '',
          zipCode: input.billingAddress.zipCode || '',
          canton: input.billingAddress.canton || '',
        }
      : {
          fullName,
          addressLine1: shippingAddress?.addressLine1 || '',
          addressLine2: shippingAddress?.addressLine2 || '',
          city: shippingAddress?.city || '',
          zipCode: shippingAddress?.zipCode || '',
          canton: shippingAddress?.canton || '',
        },
    subtotal: serverTotals.validatedSubtotal,
    discount_amount: serverTotals.discountAmount,
    shipping_amount: serverTotals.shippingAmount + serverTotals.carbonOffsetAmount,
    tax_amount: serverTotals.taxAmount,
    total: serverTotals.total,
    stripe_payment_intent_id: stripePaymentIntentId,
    stripe_charge_id: stripeChargeId,
    payment_method: paymentMethod,
    paid_at: paymentMethod === 'invoice' ? null : new Date().toISOString(),
    coupon_id: couponId,
    coupon_code: couponCode || null,
    affiliate_id: orderAffiliateId,
    shipping_method: shippingMethod,
    estimated_delivery: null,
    loyalty_points_earned: Math.round(serverTotals.total * 5),
    internal_note: internalNote,
    currency: serverTotals.currency,
    locale: safeLocale,
  }

  let { error: orderError } = await supabaseAdmin.from('orders').insert(orderInsertData)

  if (orderError && orderError.code === '22P02') {
    orderInsertData.status = 'confirmed'
    const retryResult = await supabaseAdmin.from('orders').insert(orderInsertData)
    orderError = retryResult.error
  }

  if (orderError) {
    if (orderError.code === '23505') {
      const { data: duplicatedOrder } = await supabaseAdmin
        .from('orders')
        .select('id, order_number, status')
        .eq('order_number', orderNumber)
        .maybeSingle()

      if (duplicatedOrder) {
        return {
          success: true,
          alreadyProcessed: true,
          orderId: duplicatedOrder.id,
          orderNumber: duplicatedOrder.order_number,
          status: duplicatedOrder.status,
          message: 'Order already processed.',
        }
      }
    }
    throw new Error(`Database error saving order: ${orderError.message}`)
  }

  const itemsToInsertWithOrderId = serverTotals.orderItemsToInsert.map((item) => ({
    ...item,
    order_id: newOrderId,
  }))

  const { error: itemsError } = await supabaseAdmin
    .from('order_items')
    .insert(itemsToInsertWithOrderId)

  if (itemsError) {
    await supabaseAdmin.from('orders').delete().eq('id', newOrderId)
    throw new Error(`Database error saving order items: ${itemsError.message}`)
  }

  // Increment coupon uses_count if a DB coupon was redeemed
  if (couponId) {
    try {
      const { data: cRow } = await supabaseAdmin
        .from('coupons')
        .select('uses_count')
        .eq('id', couponId)
        .maybeSingle()
      if (cRow) {
        await supabaseAdmin
          .from('coupons')
          .update({ uses_count: Number(cRow.uses_count || 0) + 1 })
          .eq('id', couponId)
      }
    } catch {}
  }

  // Record affiliate commission if referral matched
  if (orderAffiliateId) {
    const commissionAmount = Number(
      (serverTotals.validatedSubtotal * (commissionRate / 100)).toFixed(2)
    )
    const { error: commError } = await supabaseAdmin.from('affiliate_commissions').insert({
      affiliate_id: orderAffiliateId,
      order_id: newOrderId,
      status: 'pending',
      order_total: serverTotals.validatedSubtotal,
      rate: commissionRate,
      amount: commissionAmount,
    })

    if (!commError) {
      const { data: currentAff } = await supabaseAdmin
        .from('affiliates')
        .select('total_orders, total_revenue, balance, total_commission, pending_commission')
        .eq('id', orderAffiliateId)
        .maybeSingle()

      if (currentAff) {
        await supabaseAdmin
          .from('affiliates')
          .update({
            total_orders: (currentAff.total_orders || 0) + 1,
            total_revenue: Number(currentAff.total_revenue || 0) + serverTotals.validatedSubtotal,
            balance: Number(currentAff.balance || 0) + commissionAmount,
            total_commission: Number(currentAff.total_commission || 0) + commissionAmount,
            pending_commission: Number(currentAff.pending_commission || 0) + commissionAmount,
          })
          .eq('id', orderAffiliateId)

        try {
          const { data: affRecord } = await supabaseAdmin
            .from('affiliates')
            .select('profile_id, profile:profiles!profile_id(email, full_name)')
            .eq('id', orderAffiliateId)
            .maybeSingle()

          const affProf = Array.isArray(affRecord?.profile) ? affRecord?.profile[0] : affRecord?.profile
          if (affProf?.email) {
            await emailService.sendCommissionEarned(
              affProf.email,
              affProf.full_name || 'UFO Partner',
              commissionAmount,
              orderNumber,
              serverTotals.validatedSubtotal,
              couponCode || 'REFERRAL',
              commissionRate
            )
          }
        } catch {}
      }
    }
  }

  const emailOrderData = {
    ...orderInsertData,
    email,
    created_at: orderInsertData.paid_at || new Date().toISOString(),
    is_preorder: true,
    estimated_ship_date: PREORDER_CONFIG.estimatedShipDate,
    delivery_method: 'shipping',
  }

  await Promise.all([
    emailService.sendOrderConfirmation(emailOrderData, itemsToInsertWithOrderId),
    emailService.sendAdminNotification(emailOrderData, itemsToInsertWithOrderId),
  ])

  return {
    success: true,
    orderId: newOrderId,
    orderNumber,
    status: orderInsertData.status,
    message: 'Pre-order created and email delivery queued.',
  }
}
