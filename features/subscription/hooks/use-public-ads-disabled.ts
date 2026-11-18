/**
 * Paid-plan ad gate for the public game page (spec 2.7). The page is served from a
 * shared cache, identical for everyone, so the plan is resolved in the browser only:
 *  - no Gotty session, or a guest → ads as before, no extra request (and no session is
 *    ever created here);
 *  - a member → ask the backend BEFORE the ad script may load; paid → no script, no
 *    rails; a failed lookup → last known state in this browser, else ads.
 * The page content never waits for this.
 */
'use client'

import { useEffect, useSyncExternalStore } from 'react'

import { sessionStore } from '@/features/auth'

import { getSubscriptionStatus } from '../services/subscription-client'
import { subscriptionStore } from '../stores/subscription-store'

export function usePublicAdsDisabled(): boolean {
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  )
  const plan = useSyncExternalStore(
    subscriptionStore.subscribe,
    subscriptionStore.getSnapshot,
    subscriptionStore.getServerSnapshot,
  )
  const memberId = session.session && !session.session.guest ? session.session.id : null

  useEffect(() => {
    if (!memberId) return
    subscriptionStore.begin(memberId)
    getSubscriptionStatus()
      .then(({ subscription }) => subscriptionStore.apply(memberId, subscription))
      .catch(() => subscriptionStore.fallback(memberId))
  }, [memberId])

  // Until the stored session is read, we can't tell a member from a visitor.
  if (!session.hydrated) return true
  if (!memberId) return false
  const resolved = plan.accountId === memberId && plan.resolved
  return !resolved || plan.subscription?.active === true
}
