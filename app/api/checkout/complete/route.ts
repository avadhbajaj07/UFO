import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { persistCompletedOrder } from '@/lib/checkout/complete-order'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Only the authenticated session may own an order. Never trust a profile ID from request body.
    const supabaseUser = createClient()
    const {
      data: { user },
    } = await supabaseUser.auth.getUser()

    const result = await persistCompletedOrder({
      orderNumber: body.orderNumber,
      email: body.email,
      fullName: body.fullName,
      phone: body.phone,
      shippingAddress: body.shippingAddress,
      billingAddress: body.billingAddress,
      shippingMethod: body.shippingMethod,
      deliveryMethod: body.deliveryMethod,
      currency: body.currency,
      locale: body.locale,
      paymentMethod: body.paymentMethod,
      items: body.items,
      carbonOffset: body.carbonOffset,
      couponCode: body.couponCode,
      stripeSessionId: body.stripeSessionId,
      profileId: user?.id ?? null,
      referralCookie: req.cookies.get('ufo_referral_code')?.value || null,
    })

    return NextResponse.json(result)
  } catch (err: any) {
    const statusCode = Number(err?.statusCode) || 500
    console.error('❌ Error in checkout complete handler:', err)
    return NextResponse.json(
      { error: statusCode < 500 ? err.message : 'An error occurred during order validation.' },
      { status: statusCode }
    )
  }
}
