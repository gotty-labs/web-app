/**
 * Web purchase flow (spec 2.4), driven by the RevenueCat web SDK — never a return URL:
 *
 *  1. «Subscribe» → `purchase_started`; refresh the backend state first. Verified and
 *     already paid (another tab / platform) → apply it: `/plus` shows the status screen,
 *     no error, no `purchase_failed`. Anything else (incl. a failed check) continues.
 *  2. SDK checkout (in page). Cancelled → back to the loaded paywall, silently.
 *     Error → `purchase_failed` with a stable reason + the caller's error toast.
 *  3. Completed → «Activating»: poll `refresh=true` every 3s for at most 60s (the first
 *     answer may already be active). Active → `purchase_completed` ONCE + success.
 *     Timeout → `purchase_failed` (`activation_timeout`) once per payment; «Check again»
 *     polls again and a late activation still emits `purchase_completed`.
 *
 * A single operation at a time (double clicks are ignored); leaving the screen stops
 * polling. Event product/period always come from the package the user selected.
 */
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { DateTime } from 'luxon'

import { ACTIVATION_POLL_INTERVAL, ACTIVATION_TIMEOUT } from '../config/subscription'
import { purchasePlan, type PlanOption } from '../services/revenuecat-client'
import { getSubscriptionStatus } from '../services/subscription-client'
import { subscriptionStore } from '../stores/subscription-store'
import {
  trackPurchaseCompleted,
  trackPurchaseFailed,
  trackPurchaseStarted,
} from '../utils/analytics'

export type PurchasePhase = 'idle' | 'purchasing' | 'activating' | 'timeout' | 'success'

interface Payment {
  option: PlanOption
  /** False for an «already owned» confirmation: no purchase events then. */
  tracked: boolean
  completedTracked: boolean
  timeoutTracked: boolean
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export function useWebPurchase({
  accountId,
  email,
  locale,
  onFailed,
}: {
  accountId: string
  email: string
  locale: string
  onFailed: () => void
}) {
  const [phase, setPhase] = useState<PurchasePhase>('idle')
  const busy = useRef(false)
  const payment = useRef<Payment | null>(null)
  const run = useRef(0)

  useEffect(
    () => () => {
      run.current += 1 // stop any polling loop on unmount
    },
    [],
  )

  const activate = useCallback(async () => {
    const current = payment.current
    if (!current) return
    const token = ++run.current
    setPhase('activating')
    const deadline = DateTime.now().plus(ACTIVATION_TIMEOUT)

    for (;;) {
      try {
        const { subscription } = await getSubscriptionStatus({ refresh: true })
        if (token !== run.current) return
        if (subscription.active) {
          if (current.tracked && !current.completedTracked) {
            current.completedTracked = true
            trackPurchaseCompleted({
              productId: current.option.productId,
              plan: current.option.plan,
            })
          }
          setPhase('success')
          // Ads disappear without a reload: the app-zone gate reads this store.
          subscriptionStore.apply(accountId, subscription)
          return
        }
      } catch {
        if (token !== run.current) return
      }
      if (DateTime.now() >= deadline) break
      await wait(ACTIVATION_POLL_INTERVAL.toMillis())
      if (token !== run.current) return
    }

    setPhase('timeout')
    if (current.tracked && !current.timeoutTracked) {
      current.timeoutTracked = true
      trackPurchaseFailed(
        { productId: current.option.productId, plan: current.option.plan },
        'activation_timeout',
      )
    }
  }, [accountId])

  const purchase = useCallback(
    async (option: PlanOption) => {
      if (busy.current) return
      busy.current = true
      const product = { productId: option.productId, plan: option.plan }
      trackPurchaseStarted(product)
      setPhase('purchasing')

      try {
        try {
          const status = await getSubscriptionStatus({ refresh: true })
          if (status.verified && status.subscription.active) {
            subscriptionStore.apply(accountId, status.subscription)
            setPhase('idle')
            return
          }
        } catch {
          // Never block a purchase because the state could not be checked.
        }

        const outcome = await purchasePlan({ appUserId: accountId, option, email, locale })
        switch (outcome.status) {
          case 'cancelled':
            setPhase('idle')
            return
          case 'failed':
            trackPurchaseFailed(product, outcome.reason)
            setPhase('idle')
            onFailed()
            return
          case 'already_owned':
          case 'completed':
            payment.current = {
              option,
              tracked: outcome.status === 'completed',
              completedTracked: false,
              timeoutTracked: false,
            }
            await activate()
        }
      } finally {
        busy.current = false
      }
    },
    [accountId, email, locale, onFailed, activate],
  )

  const checkAgain = useCallback(() => {
    if (busy.current) return
    busy.current = true
    void activate().finally(() => {
      busy.current = false
    })
  }, [activate])

  const finish = useCallback(() => {
    payment.current = null
    setPhase('idle')
  }, [])

  return { phase, purchase, checkAgain, finish }
}
