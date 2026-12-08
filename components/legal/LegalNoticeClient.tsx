'use client'

import { useTranslation } from '@/lib/i18n'

export default function LegalNoticeClient() {
  const { t } = useTranslation()

  const rows = [
    { label: t('legal_notice_page.company_label'), value: 'UFOLABZ Sàrl' },
    { label: t('legal_notice_page.legal_form_label'), value: t('legal_notice_page.legal_form_value') },
    { label: t('legal_notice_page.address_label'), value: 'Rue des Pâquis 34, 1201 Genève, Switzerland' },
    { label: t('legal_notice_page.uid_label'), value: 'CHE-440.450.127' },
    { label: t('legal_notice_page.cr_number_label'), value: 'CH-660.3.300.026-8' },
    { label: t('legal_notice_page.registry_label'), value: t('legal_notice_page.registry_value') },
    { label: t('legal_notice_page.email_label'), value: 'team.ufolabz@outlook.com', href: 'mailto:team.ufolabz@outlook.com' },
    { label: t('legal_notice_page.website_label'), value: 'https://ufolabz.com', href: 'https://ufolabz.com' },
  ]

  return (
    <div className="pt-24">
      {/* Hero */}
      <section className="pt-28 pb-12 text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-nebula-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.3em] text-alien-green mb-4">
            {t('legal_notice_page.badge')}
          </p>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl tracking-wider text-white mb-4 uppercase">
            {t('legal_notice_page.title')}
          </h1>
          <p className="text-base sm:text-lg text-muted max-w-xl mx-auto leading-relaxed">
            {t('legal_notice_page.subtitle')}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-left mb-16">
        <div className="card-glass p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl text-white mb-4">
              {t('legal_notice_page.sec1_title')}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rows.map((row) => (
                <div key={row.label} className="rounded-xl bg-white/[0.02] border border-white/5 p-4">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
                    {row.label}
                  </dt>
                  <dd className="text-sm text-white font-medium break-words">
                    {row.href ? (
                      <a href={row.href} className="text-alien-green hover:underline">
                        {row.value}
                      </a>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="border-t border-white/5 pt-6">
            <h2 className="font-display text-xl sm:text-2xl text-white mb-2">
              {t('legal_notice_page.sec2_title')}
            </h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              {t('legal_notice_page.sec2_desc')}
            </p>
          </div>

          <div className="border-t border-white/5 pt-6">
            <h2 className="font-display text-xl sm:text-2xl text-white mb-2">
              {t('legal_notice_page.sec3_title')}
            </h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              {t('legal_notice_page.sec3_desc')}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
