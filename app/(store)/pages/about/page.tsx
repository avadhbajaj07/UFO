import AboutClient from '@/components/about/AboutClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About UFO LABZ — Sports Nutrition Made in Another Galaxy',
  description:
    'UFO LABZ is a sports nutrition brand engineered beyond Earth and designed for humans. Alien technology. Human performance.',
}

export default function AboutPage() {
  return <AboutClient />
}
