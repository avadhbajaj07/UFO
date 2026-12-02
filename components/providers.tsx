'use client'
import React, { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/auth'
import { I18nProvider } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n/config'
import type { SupportedCurrency } from '@/lib/config/pricing'

export function Providers({
  children,
  initialLocale,
  initialCurrency,
}: {
  children: React.ReactNode
  initialLocale?: Locale
  initialCurrency?: SupportedCurrency
}) {
  const { setUser, setProfile, setIsLoading } = useAuthStore()

  useEffect(() => {
    const supabase = createClient()

    // Fetch initial session
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (session?.user) {
          setUser(session.user as any)
          setProfile({
            id: session.user.id,
            email: session.user.email!,
            full_name:
              session.user.user_metadata?.full_name ||
              session.user.user_metadata?.name ||
              '',
            avatar_url: session.user.user_metadata?.avatar_url || '',
          })
        } else {
          setUser(null)
          setProfile(null)
        }
        setIsLoading(false)
      })
      .catch(() => {
        setIsLoading(false)
      })

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user as any)
        setProfile({
          id: session.user.id,
          email: session.user.email!,
          full_name:
            session.user.user_metadata?.full_name ||
            session.user.user_metadata?.name ||
            '',
          avatar_url: session.user.user_metadata?.avatar_url || '',
        })
      } else {
        setUser(null)
        setProfile(null)
      }
      setIsLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [setUser, setProfile, setIsLoading])

  return (
    <I18nProvider initialLocale={initialLocale} initialCurrency={initialCurrency}>
      {children}
    </I18nProvider>
  )
}
