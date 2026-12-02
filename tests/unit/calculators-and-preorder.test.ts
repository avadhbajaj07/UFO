import { describe, it, expect } from 'vitest'
import {
  bmi,
  bmiCategory,
  bodyFat,
  leanBodyMass,
  oneRepMax,
  waterIntake,
  calorieDeficit,
  creatineDose,
  proteinTarget,
  energy,
  macros,
} from '@/lib/tools/formulas'
import { getPreorderTimeLeft } from '@/components/home/MarqueeBanner'

describe('Fitness Calculators', () => {
  it('computes valid results for standard inputs', () => {
    expect(bmi(75, 180)).toBe(23.1)
    expect(bmiCategory(23.1)).toBe('normal')
    expect(bodyFat('male', 82, 38, 180)).toBeGreaterThan(5)
    expect(bodyFat('female', 70, 33, 165, 95)).toBeGreaterThan(10)
    expect(leanBodyMass(80, 15)).toBe(68)
    expect(oneRepMax(100, 5).avg).toBeGreaterThan(110)
    expect(waterIntake(75, 2).ml).toBeGreaterThan(3000)
    expect(calorieDeficit(2500, 0.5).dailyDeficit).toBe(550)
    expect(creatineDose(80, 'maintenance').dailyG).toBe(3)
    expect(proteinTarget(80, 'gain', 2).g).toBe(160)
    expect(energy(80, 180, 28, 'male', 2).tdee).toBeGreaterThan(2400)
    const m = macros(80, 180, 28, 'male', 2, 'maintain')
    expect(m.pctP + m.pctF + m.pctC).toBe(100)
  })

  it('never returns NaN or Infinity on invalid or boundary inputs', () => {
    const results = [
      bmi(0, 0),
      bmi(75, 0),
      bodyFat('male', 35, 38, 180), // waist < neck
      bodyFat('female', 30, 40, 0, 10), // cm = 0
      leanBodyMass(80, 150),
      oneRepMax(100, 37).avg, // Brzycki boundary
      oneRepMax(100, 0).avg,
      waterIntake(0, 0).ml,
      calorieDeficit(2000, 0).weeksTo5kg,
    ]
    for (const r of results) {
      expect(Number.isFinite(r)).toBe(true)
      expect(Number.isNaN(r)).toBe(false)
    }
  })
})

describe('Pre-Order Batch 01 Countdown', () => {
  it('computes non-zero remaining time before Europe/Zurich deadline', () => {
    const deadline = '2026-12-07T23:59:59+01:00'
    const before = new Date('2026-12-02T10:00:00+01:00').getTime()
    const tl = getPreorderTimeLeft(deadline, before)
    expect(tl.expired).toBe(false)
    expect(tl.days).toBe(5)
    expect(tl.hours).toBe(13)
  })

  it('marks campaign expired after deadline passes', () => {
    const deadline = '2026-12-07T23:59:59+01:00'
    const after = new Date('2026-12-08T00:00:05+01:00').getTime()
    const tl = getPreorderTimeLeft(deadline, after)
    expect(tl.expired).toBe(true)
    expect(tl.days).toBe(0)
  })
})
