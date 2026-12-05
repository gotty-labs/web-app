/**
 * The Plus member's «Price alerts» list in Settings (card «Precios», §2.10): pages of
 * 20, most recently changed first, plus the e-mail switch. Mount it under a `key` per
 * account so a new member never sees the previous one's list.
 *
 *  - The e-mail switch is optimistic: it moves at once, locks while the `PATCH` runs
 *    and goes back with the general error toast when it fails.
 *  - Reactivating saves the alert again with the same offers and condition.
 *  - Deleting removes the item at once and puts it back in place when it fails.
 *  - Any `403` means the account is no longer Plus: `plusLost` is set and the block
 *    shows the free member's state instead.
 */
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { useErrorMessage } from '@/lib/i18n/hooks/use-error-message'
import { useLocale } from '@/lib/i18n/hooks/use-i18n'
import type { PriceAlert } from '@/lib/domain/models'

import {
  deletePriceAlert,
  getPriceAlerts,
  isPlusRequired,
  setPriceAlertEmail,
  upsertPriceAlert,
} from '../services/prices-client'
import { trackPriceAlertDeleted } from '../utils/analytics'

type Phase = 'loading' | 'error' | 'ready' | 'plus-lost'

interface ListState {
  phase: Phase
  items: PriceAlert[]
  nextCursor: string | undefined
  emailEnabled: boolean
  pushAvailable: boolean
  loadingMore: boolean
  moreError: boolean
}

const INITIAL: ListState = {
  phase: 'loading',
  items: [],
  nextCursor: undefined,
  emailEnabled: true,
  pushAvailable: true,
  loadingMore: false,
  moreError: false,
}

/** Most recently changed first (ISO instants sort as strings). */
const byUpdatedAt = (a: PriceAlert, b: PriceAlert) => b.updatedAt.localeCompare(a.updatedAt)

export function usePriceAlerts() {
  const locale = useLocale()
  const errorMessage = useErrorMessage()
  const [state, setState] = useState<ListState>(INITIAL)
  const [attempt, setAttempt] = useState(0)
  const [savingEmail, setSavingEmail] = useState(false)
  const loadingMoreRef = useRef(false)

  const fail = useCallback(
    (error: unknown) => {
      if (isPlusRequired(error)) {
        setState((previous) => ({ ...previous, phase: 'plus-lost' }))
        return
      }
      toast.error(errorMessage(error))
    },
    [errorMessage],
  )

  useEffect(() => {
    let active = true
    getPriceAlerts(locale)
      .then((page) => {
        if (!active) return
        setState({
          ...INITIAL,
          phase: 'ready',
          items: [...page.items].sort(byUpdatedAt),
          nextCursor: page.nextCursor,
          emailEnabled: page.emailEnabled,
          pushAvailable: page.pushAvailable,
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        setState((previous) => ({
          ...previous,
          phase: isPlusRequired(error) ? 'plus-lost' : 'error',
        }))
      })
    return () => {
      active = false
    }
    // A retry bumps `attempt`.
  }, [locale, attempt])

  const retry = () => {
    setState(INITIAL)
    setAttempt((value) => value + 1)
  }

  const loadMore = async () => {
    const cursor = state.nextCursor
    if (!cursor || loadingMoreRef.current) return
    loadingMoreRef.current = true
    setState((previous) => ({ ...previous, loadingMore: true, moreError: false }))
    try {
      const page = await getPriceAlerts(locale, cursor)
      setState((previous) => {
        const known = new Set(previous.items.map((item) => item.gameId))
        return {
          ...previous,
          items: [...previous.items, ...page.items.filter((item) => !known.has(item.gameId))],
          nextCursor: page.nextCursor,
          loadingMore: false,
        }
      })
    } catch (error) {
      if (isPlusRequired(error)) setState((previous) => ({ ...previous, phase: 'plus-lost' }))
      else setState((previous) => ({ ...previous, loadingMore: false, moreError: true }))
    } finally {
      loadingMoreRef.current = false
    }
  }

  const setEmail = async (enabled: boolean) => {
    if (savingEmail) return
    const previousValue = state.emailEnabled
    setSavingEmail(true)
    setState((previous) => ({ ...previous, emailEnabled: enabled }))
    try {
      await setPriceAlertEmail(enabled)
    } catch (error) {
      setState((previous) => ({ ...previous, emailEnabled: previousValue }))
      fail(error)
    } finally {
      setSavingEmail(false)
    }
  }

  const reactivate = async (alert: PriceAlert) => {
    try {
      const { alert: stored } = await upsertPriceAlert(
        alert.slug,
        {
          offerIds: alert.offers.map((offer) => offer.offerId),
          condition: alert.condition,
          targetPriceCents: alert.condition === 'target' ? alert.targetPriceCents : null,
        },
        locale,
      )
      setState((previous) => ({
        ...previous,
        items: previous.items
          .map((item) => (item.gameId === stored.gameId ? stored : item))
          .sort(byUpdatedAt),
      }))
    } catch (error) {
      fail(error)
    }
  }

  const remove = async (alert: PriceAlert) => {
    const index = state.items.findIndex((item) => item.gameId === alert.gameId)
    setState((previous) => ({
      ...previous,
      items: previous.items.filter((item) => item.gameId !== alert.gameId),
    }))
    try {
      await deletePriceAlert(alert.slug)
      trackPriceAlertDeleted(alert.gameId, 'alerts_list')
    } catch (error) {
      setState((previous) => {
        if (previous.items.some((item) => item.gameId === alert.gameId)) return previous
        const items = [...previous.items]
        items.splice(Math.max(index, 0), 0, alert)
        return { ...previous, items }
      })
      fail(error)
    }
  }

  return { ...state, savingEmail, retry, loadMore, setEmail, reactivate, remove }
}
