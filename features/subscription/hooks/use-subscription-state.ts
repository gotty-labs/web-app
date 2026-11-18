/**
 * The effective paid-plan state of the current session, for any component:
 *  - `guest`     → no member session (guests are never paid);
 *  - `resolving` → member whose plan for this entry is not known yet;
 *  - `free` / `subscribed` → member, resolved (from the backend or the last known state).
 * `subscription` is the last state for the member (shown while a refresh runs).
 */
'use client'

import { useSyncExternalStore } from 'react'

import { useSession } from '@/features/auth'
import type { Subscription } from '@/lib/domain/models'

import { isSubscribed, subscriptionStore } from '../stores/subscription-store'

export type SubscriptionStateStatus = 'guest' | 'resolving' | 'free' | 'subscribed'

export interface SubscriptionState {
  status: SubscriptionStateStatus
  accountId: string | null
  subscription: Subscription | null
}

export function useSubscriptionState(): SubscriptionState {
  const { status: sessionStatus, user } = useSession()
  const snapshot = useSyncExternalStore(
    subscriptionStore.subscribe,
    subscriptionStore.getSnapshot,
    subscriptionStore.getServerSnapshot,
  )

  const accountId = sessionStatus === 'authenticated' ? (user?.id ?? null) : null
  if (!accountId) return { status: 'guest', accountId: null, subscription: null }

  const own = snapshot.accountId === accountId
  const subscription = own ? snapshot.subscription : null
  if (isSubscribed(snapshot, accountId)) return { status: 'subscribed', accountId, subscription }
  if (!own || !snapshot.resolved) return { status: 'resolving', accountId, subscription }
  return { status: 'free', accountId, subscription }
}
