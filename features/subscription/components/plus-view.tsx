/**
 * `/plus` (spec 2.3 / 2.6 web): one route, three audiences.
 *  - guest      → `PlusGuestState` (no prices, no buy button);
 *  - free       → the paywall (`paywall_viewed` once per presentation, with `?source=`
 *                 or `direct`);
 *  - subscribed → the status screen; never the paywall.
 * Opening it (also back from the Stripe portal) refreshes the state with `refresh=true`
 * while the last known one is shown; a refresh saying «no longer paid» swaps the status
 * screen for the paywall. A purchase in progress keeps the paywall flow on screen until
 * «Continue», even after the account turns paid.
 */
'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'

import { AppTopBar } from '@/components/app-top-bar'
import { Spinner } from '@/components/ui/spinner'
import { useSession } from '@/features/auth'
import { parsePaywallSource } from '@/lib/config/paywall'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'

import { usePlanOptions } from '../hooks/use-plan-options'
import { useSubscriptionState } from '../hooks/use-subscription-state'
import { useWebPurchase } from '../hooks/use-web-purchase'
import { getSubscriptionStatus } from '../services/subscription-client'
import { subscriptionStore } from '../stores/subscription-store'
import { trackPaywallViewed } from '../utils/analytics'

import { PlusGuestState } from './plus-guest-state'
import { PlusPaywall } from './plus-paywall'
import { SubscriptionStatusView } from './subscription-status-view'

function MemberPlus({ accountId, email }: { accountId: string; email: string }) {
  const t = useDictionary().plus
  const locale = useLocale()
  const source = parsePaywallSource(useSearchParams().get('source'))
  const { status, subscription } = useSubscriptionState()
  const offer = usePlanOptions(accountId)
  const onFailed = useCallback(() => toast.error(t['plus.purchase.error']), [t])
  const flow = useWebPurchase({ accountId, email, locale, onFailed })

  // Fresh state on every opening of the screen.
  useEffect(() => {
    subscriptionStore.begin(accountId)
    getSubscriptionStatus({ refresh: true })
      .then(({ subscription: fresh }) => subscriptionStore.apply(accountId, fresh))
      .catch(() => subscriptionStore.fallback(accountId))
  }, [accountId])

  const inFlow = flow.phase !== 'idle' && flow.phase !== 'purchasing'
  const showPaywall = inFlow || status === 'free'

  const viewed = useRef(false)
  useEffect(() => {
    if (!showPaywall || inFlow || viewed.current) return
    viewed.current = true
    trackPaywallViewed(source)
  }, [showPaywall, inFlow, source])

  if (showPaywall) {
    return (
      <PlusPaywall
        offer={offer}
        phase={flow.phase}
        onPurchase={flow.purchase}
        onCheckAgain={flow.checkAgain}
        onFinish={flow.finish}
      />
    )
  }
  if (status === 'subscribed' && subscription) {
    return <SubscriptionStatusView accountId={accountId} subscription={subscription} />
  }
  return (
    <div className="flex justify-center py-12">
      <Spinner className="size-6 text-muted-foreground" />
    </div>
  )
}

export function PlusView() {
  const { status, user } = useSession()

  return (
    <>
      <AppTopBar />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 md:gap-6 md:p-6">
        {status === 'authenticated' && user ? (
          <MemberPlus key={user.id} accountId={user.id} email={user.email} />
        ) : (
          <PlusGuestState />
        )}
      </main>
    </>
  )
}
