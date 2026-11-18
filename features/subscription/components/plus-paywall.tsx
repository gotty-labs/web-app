/**
 * The web paywall (spec 2.3, Moki «Web / Plus / Paywall»): one scrolling column inside
 * the shell — name + title, plan pills, plan card, «What's included», then the buy
 * button, renewal note and legal links (not pinned on the web). Offer from RevenueCat;
 * Monthly preselected when both plans are served. While buying, every control is
 * disabled; the activation / success states replace the paywall body.
 */
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ClockIcon, TriangleAlertIcon } from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { SubscriptionPlan } from '@/lib/domain/enums'
import { localizedPath } from '@/lib/i18n/paths'
import { cn } from '@/lib/utils'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { fillTemplate } from '@/lib/i18n/template'

import type { usePlanOptions } from '../hooks/use-plan-options'
import type { PurchasePhase } from '../hooks/use-web-purchase'
import type { PlanOption } from '../services/revenuecat-client'
import { formatPlanPrice } from '../utils/format'
import { freeMonths } from '../utils/savings'

import { PlusBenefits } from './plus-benefits'
import { PlusPlanCard } from './plus-plan-card'
import { PlusPlanSelector } from './plus-plan-selector'
import { PlusStateBlock } from './plus-state-block'

export function PlusPaywall({
  offer,
  phase,
  onPurchase,
  onCheckAgain,
  onFinish,
}: {
  offer: ReturnType<typeof usePlanOptions>
  phase: PurchasePhase
  onPurchase: (option: PlanOption) => void
  onCheckAgain: () => void
  onFinish: () => void
}) {
  const t = useDictionary().plus
  const locale = useLocale()
  const [choice, setChoice] = useState<SubscriptionPlan | null>(null)

  if (phase === 'activating') {
    return (
      <PlusStateBlock
        live
        icon={<Spinner />}
        title={t['plus.activating.title']}
        message={t['plus.activating.message']}
      />
    )
  }
  if (phase === 'timeout') {
    return (
      <PlusStateBlock
        live
        emphasis
        icon={<ClockIcon />}
        message={t['plus.activating.timeout']}
        action={
          <Button variant="outline" onClick={onCheckAgain}>
            {t['plus.activating.retry']}
          </Button>
        }
      />
    )
  }
  if (phase === 'success') {
    return (
      <PlusStateBlock
        live
        art
        icon={<BrandMark pixelated wrapperClassName="relative h-28 w-42 -rotate-8" sizes="168px" />}
        title={t['plus.success.title']}
        message={t['plus.success.message']}
        action={
          <Button onClick={onFinish} data-testid="button.plus.success.continue">
            {t['plus.success.continue']}
          </Button>
        }
      />
    )
  }

  // Moki «Paywall error o sin ofertas»: only the state block — no heading, no benefits.
  if (offer.state.status === 'error') {
    return (
      <PlusStateBlock
        icon={<TriangleAlertIcon />}
        title={t['plus.paywall.error.title']}
        message={t['plus.paywall.error.message']}
        action={
          <Button variant="outline" onClick={offer.retry} data-testid="button.plus.paywall.retry">
            {t['plus.paywall.error.retry']}
          </Button>
        }
      />
    )
  }

  const heading = (
    <div className="flex flex-col gap-2">
      <p className="font-pixel text-base font-semibold text-primary">{t['plus.name']}</p>
      <h1
        data-testid="label.plus.paywall.title"
        className="font-heading text-2xl font-semibold tracking-[-0.02em] md:text-3xl"
      >
        {t['plus.paywall.title']}
      </h1>
    </div>
  )

  const loading = offer.state.status === 'loading'
  const options = offer.state.status === 'ready' ? offer.state.options : []
  const purchasing = phase === 'purchasing'
  // Monthly preselected; a single served plan is preselected on its own.
  const selected = options.find((option) => option.plan === choice) ?? options[0] ?? null
  const monthly = options.find((option) => option.plan === 'monthly')
  const annual = options.find((option) => option.plan === 'annual')
  const months = freeMonths(monthly, annual)

  const price = selected ? formatPlanPrice(selected) : ''
  const annualSelected = selected?.plan === 'annual'
  const purchaseLabel = selected
    ? fillTemplate(
        annualSelected ? t['plus.paywall.purchase.per-year'] : t['plus.paywall.purchase.per-month'],
        { price },
      )
    : t['plus.paywall.purchase']

  return (
    <>
      {heading}

      <PlusPlanSelector
        options={options}
        selected={selected?.plan ?? null}
        onSelect={setChoice}
        freeMonths={months}
        loading={loading}
        disabled={purchasing}
      />

      <PlusPlanCard
        loading={loading}
        labelId="plus-plan-price"
        headline={
          selected
            ? fillTemplate(
                annualSelected
                  ? t['plus.paywall.price.per-year']
                  : t['plus.paywall.price.per-month'],
                { price },
              )
            : null
        }
        captionSize="caption"
        caption={
          selected
            ? annualSelected
              ? t['plus.paywall.plan.renews-annually']
              : t['plus.paywall.plan.renews-monthly']
            : null
        }
      />

      <PlusBenefits />

      <div className="flex flex-col gap-3">
        {/* Moki «comprando»: the button keeps full opacity and shows only the spinner;
            the renewal note and legal links dim and stop responding. */}
        <Button
          variant="contrast"
          size="pill"
          className={cn(
            'h-auto min-h-10 w-full py-2 font-semibold whitespace-normal',
            purchasing && 'disabled:opacity-100',
          )}
          disabled={loading || purchasing || !selected}
          aria-busy={purchasing}
          aria-label={purchasing ? purchaseLabel : undefined}
          data-testid="button.plus.paywall.purchase"
          onClick={() => selected && onPurchase(selected)}
        >
          {purchasing ? <Spinner className="size-4.5" /> : purchaseLabel}
        </Button>
        <p className={cn('text-xs text-muted-foreground', purchasing && 'opacity-50')}>
          {t['plus.paywall.renewal.web']}
        </p>
        <div
          className={cn(
            'flex flex-wrap gap-x-4 gap-y-1 text-sm',
            purchasing && 'pointer-events-none opacity-50',
          )}
          aria-disabled={purchasing || undefined}
        >
          <Link
            href={localizedPath('/terms', locale)}
            target="_blank"
            rel="noopener"
            tabIndex={purchasing ? -1 : undefined}
            data-testid="link.plus.paywall.terms"
            className="text-primary underline-offset-4 hover:underline"
          >
            {t['plus.paywall.terms']}
          </Link>
          <Link
            href={localizedPath('/privacy', locale)}
            target="_blank"
            rel="noopener"
            tabIndex={purchasing ? -1 : undefined}
            data-testid="link.plus.paywall.privacy"
            className="text-primary underline-offset-4 hover:underline"
          >
            {t['plus.paywall.privacy']}
          </Link>
        </div>
      </div>
    </>
  )
}
