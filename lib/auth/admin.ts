import { NextRequest } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export interface AdminAuthResult {
  authorized: boolean
  userId?: string
  email?: string
  role?: string
  via?: 'session' | 'secret'
}

/**
 * Verifies that the incoming request is from an authenticated admin/super_admin
 * Supabase user session, or (for server-to-server/cron calls) matches a configured
 * environment secret (ADMIN_API_SECRET or CRON_SECRET). Never uses hardcoded secrets.
 */
export async function verifyAdminRequest(req?: NextRequest): Promise<AdminAuthResult> {
  if (req) {
    const headerSecret =
      req.headers.get('x-admin-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()
    const querySecret = new URL(req.url).searchParams.get('secret')
    const provided = headerSecret || querySecret

    const configuredAdminSecret = process.env.ADMIN_API_SECRET
    const configuredCronSecret = process.env.CRON_SECRET

    if (
      provided &&
      ((configuredAdminSecret && provided === configuredAdminSecret) ||
        (configuredCronSecret && provided === configuredCronSecret))
    ) {
      return { authorized: true, via: 'secret', role: 'super_admin' }
    }
  }

  try {
    const supabase = createServerSupabase()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return { authorized: false }
    }

    const adminClient = createAdminClient()
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role, email')
      .eq('id', user.id)
      .maybeSingle()

    if (!profile || !['admin', 'super_admin'].includes(profile.role)) {
      return { authorized: false }
    }

    return {
      authorized: true,
      userId: user.id,
      email: profile.email || user.email || undefined,
      role: profile.role,
      via: 'session',
    }
  } catch {
    return { authorized: false }
  }
}
