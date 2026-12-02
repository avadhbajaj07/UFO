'use client'

import { useState, useEffect } from 'react'
import { Rocket } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { PREORDER_CONFIG } from '@/lib/config/preorder'

export interface TimeLeft {
  days: number
  hours: number
  minutes: number
  seconds: number
  expired: boolean
}

export function getPreorderTimeLeft(targetIso: string, nowMs: number = Date.now()): TimeLeft {
  const targetMs = new Date(targetIso).getTime()
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  }
  const diff = targetMs - nowMs
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: false,
  }
}

export default function MarqueeBanner() {
  const { t } = useTranslation()
  const targetIso = PREORDER_CONFIG.batchDeadlineIso

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getPreorderTimeLeft(targetIso))

  useEffect(() => {
    setTimeLeft(getPreorderTimeLeft(targetIso))
    const interval = setInterval(() => {
      setTimeLeft(getPreorderTimeLeft(targetIso))
    }, 1000)
    return () => clearInterval(interval)
  }, [targetIso])

  const timerBlocks: { value: number; label: string }[] = [
    { value: timeLeft.days, label: t('countdown.days') },
    { value: timeLeft.hours, label: t('countdown.hours') },
    { value: timeLeft.minutes, label: t('countdown.minutes') },
    { value: timeLeft.seconds, label: t('countdown.seconds') },
  ]

  return (
    <div className="relative w-full overflow-hidden py-5 bg-gradient-to-r from-space-800 via-nebula-900/40 to-space-800 border-y border-nebula-700/20">
      {/* Animated shimmer overlay */}
      <div
        className="pointer-events-none absolute inset-0 animate-shimmer"
        style={{
          backgroundImage:
            'linear-gradient(110deg, transparent 25%, rgba(200,80,255,0.06) 37%, rgba(255,255,255,0.04) 50%, rgba(200,80,255,0.06) 63%, transparent 75%)',
          backgroundSize: '200% 100%',
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center justify-center gap-6 px-4 sm:flex-row sm:gap-10">
        {/* Left side – Promo text */}
        <div className="flex items-center gap-3">
          <Rocket className="h-6 w-6 shrink-0 text-nebula-400" />
          <p className="font-display text-lg tracking-wider text-white sm:text-xl">
            {t('common.batch_badge')} · {t('common.launch_discount')}:{' '}
            <span className="text-alien-green text-glow-green">
              {t('stack.tier2_badge')}
            </span>
          </p>
        </div>

        {/* Right side – Countdown timer or expired campaign state */}
        {timeLeft.expired ? (
          <div className="flex items-center gap-2 bg-nebula-800/60 border border-alien-green/30 rounded-xl px-5 py-3">
            <span className="h-2 w-2 rounded-full bg-alien-green animate-pulse" />
            <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-alien-green">
              {t('common.batch_ship_notice')}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3">
            {timerBlocks.map((block) => (
              <div
                key={block.label}
                className="group flex flex-col items-center bg-nebula-800/60 border border-nebula-600/30 rounded-xl px-2.5 py-2 sm:px-4 sm:py-3 transition-shadow duration-300 hover:shadow-glow-purple"
              >
                <span className="font-mono text-xl sm:text-2xl font-bold text-white" suppressHydrationWarning>
                  {String(block.value).padStart(2, '0')}
                </span>
                <span className="text-[10px] uppercase tracking-widest text-nebula-400">
                  {block.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
