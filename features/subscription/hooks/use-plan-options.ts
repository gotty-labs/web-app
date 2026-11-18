/**
 * Paywall offer for the account, from the RevenueCat web SDK (asked when the paywall
 * opens; nothing is cached beyond the SDK). No served monthly/annual product, a
 * missing public key or a network failure → `error` (with `retry`).
 */
'use client'

import { useCallback, useEffect, useState } from 'react'

import { getPlanOptions, type PlanOption } from '../services/revenuecat-client'

export type PlanOptionsState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; options: PlanOption[] }

export function usePlanOptions(accountId: string): {
  state: PlanOptionsState
  retry: () => void
} {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ attempt: number; state: PlanOptionsState } | null>(null)

  useEffect(() => {
    let active = true
    getPlanOptions(accountId)
      .then((options) => {
        if (!active) return
        setResult({
          attempt,
          state: options.length > 0 ? { status: 'ready', options } : { status: 'error' },
        })
      })
      .catch(() => {
        if (active) setResult({ attempt, state: { status: 'error' } })
      })
    return () => {
      active = false
    }
  }, [accountId, attempt])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  // A result for an older attempt means the retry is still loading.
  const state: PlanOptionsState =
    result && result.attempt === attempt ? result.state : { status: 'loading' }
  return { state, retry }
}
