/**
 * Plan pills (Moki «PlusPlanSelector»): a single-choice radio group — arrow keys move
 * the selection, focus is visible, the screen reader announces plan and state. The
 * annual pill carries the «{n} months free» tag whether or not it is selected; it
 * starts where the plan name ends and sticks out above the pill, never over a name. Pills wrap to a second line
 * (with room for the tag) when zoomed text doesn't fit one row.
 */
'use client'

import { RadioGroup } from 'radix-ui'

import type { SubscriptionPlan } from '@/lib/domain/enums'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { fillTemplate } from '@/lib/i18n/template'
import { cn } from '@/lib/utils'

import type { PlanOption } from '../services/revenuecat-client'

export function PlusPlanSelector({
  options,
  selected,
  onSelect,
  freeMonths,
  loading = false,
  disabled = false,
}: {
  options: readonly PlanOption[]
  selected: SubscriptionPlan | null
  onSelect: (plan: SubscriptionPlan) => void
  freeMonths: number | null
  loading?: boolean
  disabled?: boolean
}) {
  const t = useDictionary().plus

  if (loading) {
    return (
      // Moki «Paywall cargando»: two pill placeholders where the plans will be.
      <div className="flex items-center gap-2 pt-2" aria-hidden>
        <div className="h-8 w-21.5 rounded-full bg-muted" />
        <div className="h-8 w-17.5 rounded-full bg-muted" />
      </div>
    )
  }

  const savings =
    freeMonths === null
      ? null
      : freeMonths === 1
        ? t['plus.paywall.savings.one']
        : fillTemplate(t['plus.paywall.savings.other'], { count: freeMonths })

  return (
    <RadioGroup.Root
      aria-label={t['plus.paywall.title']}
      value={selected ?? undefined}
      onValueChange={(value) => onSelect(value as SubscriptionPlan)}
      disabled={disabled}
      orientation="horizontal"
      className="flex flex-wrap items-center gap-x-2 gap-y-4 pt-2"
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.plan}
          value={option.plan}
          data-testid={`button.plus.paywall.product.${option.plan}`}
          className={cn(
            'relative flex h-8 items-center rounded-full border px-4 text-sm font-semibold transition-colors outline-none',
            'focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50',
            'data-[state=checked]:border-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background',
            'data-[state=unchecked]:border-input data-[state=unchecked]:hover:bg-muted',
          )}
        >
          {option.plan === 'monthly'
            ? t['plus.paywall.plan.monthly']
            : t['plus.paywall.plan.annual']}
          {option.plan === 'annual' && savings ? (
            // Zero-width anchor where the label ends, as tall as the pill: the tag follows
            // the label's width in every language (Moki: label end − 4px, 11px above).
            <span className="relative w-0 self-stretch">
              <span
                data-testid="label.plus.paywall.savings"
                className="absolute -top-2.75 -left-1 flex h-5 -rotate-4 items-center rounded-full border-2 border-background bg-success px-2 text-caption-small font-bold whitespace-nowrap text-success-foreground"
              >
                {savings}
              </span>
            </span>
          ) : null}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
