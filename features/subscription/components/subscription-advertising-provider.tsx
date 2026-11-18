/**
 * App-zone ad gate driven by the paid plan (spec 2.7). A subscribed member gets no ad
 * script, slot, «Ads» label or AdBlock detection; for a member the script also waits
 * until this entry's plan is known. Guests keep ads exactly as before. The ad surfaces'
 * «Remove ads» / «Go Plus» entries go through `openPlus` (auth prompt first for guests).
 */
'use client'

import type { ReactNode } from 'react'

import { AdvertisingProvider } from '@/features/advertising'

import { usePlusEntry } from '../hooks/use-plus-entry'
import { useSubscriptionState } from '../hooks/use-subscription-state'

export function SubscriptionAdvertisingProvider({ children }: { children: ReactNode }) {
  const { status } = useSubscriptionState()
  const openPlus = usePlusEntry()

  return (
    <AdvertisingProvider
      disabled={status === 'resolving' || status === 'subscribed'}
      onGoPlus={openPlus}
    >
      {children}
    </AdvertisingProvider>
  )
}
