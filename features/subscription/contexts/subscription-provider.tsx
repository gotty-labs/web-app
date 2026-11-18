/**
 * App-zone «Gotty Plus» provider: keeps the member's plan in sync (see
 * `useSubscriptionSync`) and exposes `openPlus(source)`, the single resolution of an
 * entry point (spec 2.1):
 *  - member (free or subscribed) → `/plus?source=…` (the route shows the paywall or the
 *    status screen);
 *  - guest → the existing auth prompt; after signing in or registering, `/plus`;
 *    «Continue as guest» → nothing else. The guest's source is local to this provider
 *    (a ref): it is resolved here, when the session or the prompt changes, and never
 *    relayed through a global store.
 * Mounted once in the `(app)` layout, inside `StartupProvider`.
 */
'use client'

import { createContext, useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'

import { authPromptStore, useSession } from '@/features/auth'
import { plusHref, type PaywallEntrySource } from '@/lib/config/paywall'

import { useSubscriptionSync } from '../hooks/use-subscription-sync'

export interface SubscriptionContextValue {
  openPlus: (source: PaywallEntrySource) => void
}

export const SubscriptionContext = createContext<SubscriptionContextValue | null>(null)

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  useSubscriptionSync()
  const router = useRouter()
  const { status } = useSession()
  const authOpen = useSyncExternalStore(
    authPromptStore.subscribe,
    authPromptStore.getSnapshot,
    authPromptStore.getServerSnapshot,
  )
  // Source of a guest's Plus entry while the auth prompt it opened is on screen.
  const pending = useRef<PaywallEntrySource | null>(null)

  useEffect(() => {
    const source = pending.current
    if (!source) return
    if (status === 'authenticated') {
      pending.current = null
      router.push(plusHref(source))
    } else if (status === 'guest' && !authOpen) {
      pending.current = null
    }
  }, [status, authOpen, router])

  const openPlus = useCallback(
    (source: PaywallEntrySource) => {
      if (status === 'authenticated') {
        router.push(plusHref(source))
        return
      }
      pending.current = source
      authPromptStore.show()
    },
    [status, router],
  )

  const value = useMemo(() => ({ openPlus }), [openPlus])
  return <SubscriptionContext value={value}>{children}</SubscriptionContext>
}
