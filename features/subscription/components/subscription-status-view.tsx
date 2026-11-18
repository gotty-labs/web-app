/**
 * Status screen for a paid member (spec 2.6), replacing the paywall: plan + renewal or
 * end date, the billing-grace warning, and how to manage it. Only a web (Stripe)
 * purchase is managed here: «Manage» opens, in the same tab, the Stripe customer portal
 * URL RevenueCat holds for the account. App Store / Google Play purchases get a plain
 * hint; courtesy and Test Store grants get neither.
 */
'use client'

import { useState } from 'react'
import { TriangleAlertIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Subscription } from '@/lib/domain/models'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { fillTemplate } from '@/lib/i18n/template'

import { getManagementUrl } from '../services/revenuecat-client'
import { formatSubscriptionDate } from '../utils/format'

import { PlusPlanCard } from './plus-plan-card'

export function SubscriptionStatusView({
  accountId,
  subscription,
}: {
  accountId: string
  subscription: Subscription
}) {
  const t = useDictionary().plus
  const locale = useLocale()
  const [opening, setOpening] = useState(false)

  const date = formatSubscriptionDate(subscription.expiresAt, locale)
  const promotional = subscription.store === 'promotional'
  const plan = promotional
    ? null
    : subscription.plan === 'annual'
      ? t['plus.status.plan.annual']
      : subscription.plan === 'monthly'
        ? t['plus.status.plan.monthly']
        : null
  const dateLine = !date
    ? null
    : promotional
      ? fillTemplate(t['plus.status.promotional'], { date })
      : fillTemplate(subscription.willRenew ? t['plus.status.renews'] : t['plus.status.ends'], {
          date,
        })
  const hint =
    subscription.store === 'app_store'
      ? t['plus.status.manage-hint.ios']
      : subscription.store === 'play_store'
        ? t['plus.status.manage-hint.android']
        : null

  async function manage() {
    if (opening) return
    setOpening(true)
    try {
      const url = await getManagementUrl(accountId)
      if (!url) throw new Error('No management URL for this customer')
      window.location.assign(url)
    } catch {
      toast.error(t['plus.status.manage.error'])
      setOpening(false)
    }
  }

  return (
    <>
      <h1
        data-testid="label.plus.status.title"
        className="font-heading text-2xl font-semibold tracking-[-0.02em] md:text-3xl"
      >
        {t['plus.name']}
      </h1>

      {/* Moki «PlusStatusCard»: notice, card and the manage action 16px apart. */}
      <div className="flex flex-col gap-4">
        {subscription.billingIssue ? (
          <div
            role="alert"
            data-testid="label.plus.status.billing_issue"
            className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/12 px-4 py-3 text-sm"
          >
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            <p className="min-w-0 flex-1">{t['plus.status.billing-issue']}</p>
          </div>
        ) : null}

        <PlusPlanCard
          headline={plan ? <span data-testid="label.plus.status.plan">{plan}</span> : null}
          caption={dateLine ? <span data-testid="label.plus.status.date">{dateLine}</span> : null}
        />

        {subscription.store === 'stripe' ? (
          <Button
            variant="outline"
            className="self-start"
            onClick={manage}
            disabled={opening}
            data-testid="button.plus.status.manage"
          >
            {opening ? <Spinner data-icon="inline-start" /> : null}
            {t['plus.status.manage']}
          </Button>
        ) : hint ? (
          <p data-testid="label.plus.status.manage_hint" className="text-sm text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    </>
  )
}
