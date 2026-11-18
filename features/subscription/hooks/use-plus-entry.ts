/** `openPlus(source)` from the app-zone `SubscriptionProvider` (see its doc). */
'use client'

import { useContext } from 'react'

import { SubscriptionContext } from '../contexts/subscription-provider'

export function usePlusEntry() {
  const ctx = useContext(SubscriptionContext)
  if (!ctx) throw new Error('usePlusEntry must be used within a <SubscriptionProvider>')
  return ctx.openPlus
}
