import { NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { persistCompletedOrder } from '@/lib/checkout/complete-order'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!webhookSecret) {
    console.error('[STRIPE WEBHOOK] STRIPE_WEBHOOK_SECRET is not configured.')
    return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 500 })
  }

  const signature = req.headers.get('stripe-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header.' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    const rawBody = await req.text()
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
  } catch (err: any) {
    console.error('[STRIPE WEBHOOK] Signature verification failed:', err?.message)
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const sessionObj = event.data.object as Stripe.Checkout.Session
        if (sessionObj.payment_status === 'paid') {
          const fullSession = await stripe.checkout.sessions.retrieve(sessionObj.id, {
            expand: ['payment_intent', 'payment_intent.latest_charge'],
          })
          await persistCompletedOrder({ stripeSessionId: fullSession.id }, fullSession)
        }
        break
      }

      case 'checkout.session.expired': {
        const sessionObj = event.data.object as Stripe.Checkout.Session
        console.log(`[STRIPE WEBHOOK] Checkout session expired: ${sessionObj.id}`)
        break
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge
        const paymentIntentId =
          typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : charge.payment_intent?.id

        if (paymentIntentId) {
          const supabaseAdmin = createAdminClient()
          const { data: order } = await supabaseAdmin
            .from('orders')
            .select('id, status')
            .eq('stripe_payment_intent_id', paymentIntentId)
            .maybeSingle()

          if (order && order.status !== 'refunded') {
            await supabaseAdmin
              .from('orders')
              .update({ status: 'refunded' })
              .eq('id', order.id)
          }
        }
        break
      }

      default:
        break
    }

    return NextResponse.json({ received: true, type: event.type })
  } catch (err: any) {
    console.error(`[STRIPE WEBHOOK] Error processing ${event.type}:`, err)
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 })
  }
}
