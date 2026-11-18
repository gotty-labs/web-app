/**
 * «What's included»: one row per benefit (icon, title, description) in a card. Each row
 * has a minimum column width, so the list flows to two columns once two fit and stays a
 * single column on phones. Text wraps; nothing is truncated.
 */
'use client'

import { useDictionary } from '@/lib/i18n/hooks/use-i18n'

import { PLUS_BENEFITS } from '../config/benefits'

export function PlusBenefits() {
  const t = useDictionary().plus

  return (
    <section aria-labelledby="plus-benefits-title" className="flex flex-col gap-4 md:gap-6">
      <h2 id="plus-benefits-title" className="font-heading text-lg font-semibold">
        {t['plus.paywall.benefits.title']}
      </h2>
      <ul className="flex flex-wrap gap-4 rounded-2xl border bg-card p-4">
        {PLUS_BENEFITS.map(({ id, icon: Icon, titleKey, descriptionKey }) => (
          <li key={id} className="flex flex-[1_1_var(--spacing-plus-benefit)] items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/18 text-primary">
              <Icon aria-hidden className="size-4.5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-sm font-semibold">{t[titleKey]}</p>
              <p className="text-xs text-muted-foreground">{t[descriptionKey]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
