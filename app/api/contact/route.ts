import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { Resend } from 'resend'

export const dynamic = 'force-dynamic'

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(5).max(5000),
  honeypot: z.string().optional(),
})

const rateLimitMap = new Map<string, { count: number; expiresAt: number }>()

function isLimited(ip: string): boolean {
  const now = Date.now()
  const rec = rateLimitMap.get(ip)
  if (!rec || now > rec.expiresAt) {
    rateLimitMap.set(ip, { count: 1, expiresAt: now + 10 * 60 * 1000 })
    return false
  }
  rec.count += 1
  return rec.count > 5
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => ({}))
    if (raw.honeypot && String(raw.honeypot).length > 0) {
      return NextResponse.json({ ok: true })
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    if (isLimited(ip)) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 })
    }

    const parsed = ContactSchema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid contact form input.' }, { status: 400 })
    }

    const { name, email, subject, message } = parsed.data
    const resendKey = process.env.RESEND_API_KEY
    const toEmail = process.env.ADMIN_NOTIFICATION_EMAIL || 'team.ufolabz@outlook.com'
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'UFO LABZ <support@ufolabz.com>'

    if (resendKey) {
      const resend = new Resend(resendKey)
      await resend.emails.send({
        from: fromEmail,
        to: toEmail,
        replyTo: email,
        subject: `[UFO LABZ Contact] ${subject}`,
        html: `<div style="font-family:sans-serif;max-width:600px">
          <h2>New Contact Message</h2>
          <p><strong>Name:</strong> ${esc(name)}</p>
          <p><strong>Email:</strong> ${esc(email)}</p>
          <p><strong>Subject:</strong> ${esc(subject)}</p>
          <p><strong>Message:</strong></p>
          <pre style="white-space:pre-wrap;font-family:inherit">${esc(message)}</pre>
        </div>`,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    console.error('[CONTACT API] Error:', err)
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 })
  }
}
