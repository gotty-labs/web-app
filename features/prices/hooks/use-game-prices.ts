/**
 * The detail's prices for whoever is browsing (§2.5, §4.4). The static page never
 * carries them: after hydration the browser asks `GET /game/public/:slug/prices` once
 * the stored session is known, and asks again when it changes (sign-in, another
 * member) or when the account becomes Plus (or stops being Plus), so «My consoles», the
 * Plus state and the alert are the current ones. A failed request leaves no block and
 * no visible error; the next reload tries again.
 *
 *  - `prices`: the last answer (kept while a newer one loads, so the block never blinks);
 *  - `fresh`: the answer belongs to the current session and plan;
 *  - `setAlert`: applies a saved or deleted alert without asking again.
 */
'use client'

import { useCallback, useEffect, useState } from 'react'

import { useSession } from '@/features/auth'
import { useSubscriptionState } from '@/features/subscription'
import type { GamePrices, PriceAlert } from '@/lib/domain/models'
import { useLocale } from '@/lib/i18n/hooks/use-i18n'

import { getPublicGamePrices } from '../services/prices-client'

interface Loaded {
  key: string
  prices: GamePrices | null
}

export interface GamePricesState {
  prices: GamePrices | null
  fresh: boolean
  setAlert: (alert: PriceAlert | null) => void
}

export function useGamePrices(slug: string): GamePricesState {
  const locale = useLocale()
  const { status, user } = useSession()
  const plus = useSubscriptionState().status === 'subscribed'
  // Visitors and guests get the same answer; a member gets their own.
  const key = status === 'loading' ? null : `${slug}:${locale}:${user?.id ?? 'anonymous'}:${plus}`
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    getPublicGamePrices(slug, locale, controller.signal)
      .then((prices) => setLoaded({ key, prices }))
      .catch(() => {
        // Silent by design: the static page stays complete without the block.
        if (!controller.signal.aborted) setLoaded({ key, prices: null })
      })
    return () => controller.abort()
  }, [key, slug, locale])

  const setAlert = useCallback(
    (alert: PriceAlert | null) =>
      setLoaded((previous) =>
        previous?.prices ? { ...previous, prices: { ...previous.prices, alert } } : previous,
      ),
    [],
  )

  return { prices: loaded?.prices ?? null, fresh: key !== null && loaded?.key === key, setAlert }
}
