/**
 * Resolves the member's paid plan ONCE per account per web entry (app zone):
 *  - the account the startup call was made for → its `subscription` field (absent or a
 *    failed startup → last known state, else free);
 *  - an account signed in later in the visit → `GET /paywall/subscription`.
 * Guests / sign-out clear the stored state. Mounted once by `SubscriptionProvider`.
 */
'use client'

import { useEffect, useRef } from 'react'

import { useStartup } from '@/features/app-config'
import { useSession } from '@/features/auth'

import { getSubscriptionStatus } from '../services/subscription-client'
import { subscriptionStore } from '../stores/subscription-store'

const NO_MEMBER = Symbol('no-member')

export function useSubscriptionSync(): void {
  const { status, user } = useSession()
  const startup = useStartup()
  const handled = useRef<string | typeof NO_MEMBER | null>(null)

  const accountId = status === 'authenticated' ? (user?.id ?? null) : null

  useEffect(() => {
    if (status === 'loading' || status === 'unauthenticated') return

    if (!accountId) {
      if (handled.current !== NO_MEMBER) {
        handled.current = NO_MEMBER
        subscriptionStore.clear()
      }
      return
    }
    if (handled.current === accountId) return

    subscriptionStore.begin(accountId)
    // The startup answer (if it was made for this account) is the entry's lookup.
    if (startup.loading) return
    handled.current = accountId

    if (startup.accountId === accountId) {
      const fromStartup = startup.startup?.subscription
      if (fromStartup) subscriptionStore.apply(accountId, fromStartup)
      else subscriptionStore.fallback(accountId)
      return
    }

    getSubscriptionStatus()
      .then(({ subscription }) => subscriptionStore.apply(accountId, subscription))
      .catch(() => subscriptionStore.fallback(accountId))
  }, [status, accountId, startup.loading, startup.accountId, startup.startup])
}
