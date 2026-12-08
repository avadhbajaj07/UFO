import LegalNoticeClient from '@/components/legal/LegalNoticeClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Legal Notice (Mentions légales) | UFOLABZ Sàrl',
  description:
    'Official Legal Notice and company imprint for UFOLABZ Sàrl (CHE-440.450.127), Rue des Pâquis 34, 1201 Genève, Switzerland.',
  alternates: { canonical: 'https://ufolabz.com/pages/legal-notice' },
}

export default function LegalNoticePage() {
  return <LegalNoticeClient />
}
