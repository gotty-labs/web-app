/**
 * Effective paid-plan state of the signed-in account, as an observable store
 * (`useSyncExternalStore`). The backend is the source of truth; this keeps:
 *  - the last state received, persisted in `localStorage` tied to the account id, so a
 *    failed lookup falls back to it (and to "free" when there is none);
 *  - `resolved`, false while this entry's lookup is in flight: for a member, ads must
 *    not load until the plan is known.
 *
 * Writes for an account that is no longer the current one are ignored, so a late
 * response from a previous session can never paint another account's plan.
 */
import type { Subscription } from '@/lib/domain/models'

import { SUBSCRIPTION_STORAGE_KEY } from '../config/subscription'

export interface SubscriptionSnapshot {
  /** Member account the state belongs to; `null` for guests / no session. */
  accountId: string | null
  subscription: Subscription | null
  resolved: boolean
}

interface StoredSubscription {
  accountId: string
  subscription: Subscription
}

const SERVER_SNAPSHOT: SubscriptionSnapshot = {
  accountId: null,
  subscription: null,
  resolved: false,
}
let snapshot: SubscriptionSnapshot = SERVER_SNAPSHOT

const listeners = new Set<() => void>()
function set(next: SubscriptionSnapshot): void {
  snapshot = next
  for (const listener of listeners) listener()
}

function readStored(accountId: string): Subscription | null {
  try {
    const raw = window.localStorage.getItem(SUBSCRIPTION_STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as StoredSubscription
    return stored.accountId === accountId ? stored.subscription : null
  } catch {
    return null
  }
}

function writeStored(value: StoredSubscription | null): void {
  try {
    if (value) window.localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(value))
    else window.localStorage.removeItem(SUBSCRIPTION_STORAGE_KEY)
  } catch {
    // Best effort: the in-memory snapshot still applies to this document.
  }
}

export const subscriptionStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: (): SubscriptionSnapshot => snapshot,
  getServerSnapshot: (): SubscriptionSnapshot => SERVER_SNAPSHOT,

  /**
   * `accountId` became the current member: show its last known state, not resolved yet.
   * A no-op for the current account (an extra refresh must not hide a resolved state).
   */
  begin(accountId: string): void {
    if (snapshot.accountId === accountId) return
    set({ accountId, subscription: readStored(accountId), resolved: false })
  },
  /** The backend answered for `accountId`. */
  apply(accountId: string, subscription: Subscription): void {
    if (snapshot.accountId !== accountId) return
    writeStored({ accountId, subscription })
    set({ accountId, subscription, resolved: true })
  },
  /** The lookup failed: last known state for the account, or free. */
  fallback(accountId: string): void {
    if (snapshot.accountId !== accountId) return
    set({ accountId, subscription: readStored(accountId), resolved: true })
  },
  /** Guest / signed out: never paid, and the stored state is erased. */
  clear(): void {
    writeStored(null)
    if (snapshot.accountId === null && snapshot.resolved) return
    set({ accountId: null, subscription: null, resolved: true })
  },
}

/** Is `accountId` (a member) on the paid plan, per the current snapshot? */
export function isSubscribed(state: SubscriptionSnapshot, accountId: string | null): boolean {
  return accountId !== null && state.accountId === accountId && state.subscription?.active === true
}
