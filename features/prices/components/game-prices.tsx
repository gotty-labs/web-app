/**
 * «Prices» block of the public game detail (card «Precios de juegos», §2.5–2.7, §4.4).
 * It renders nothing until the browser's prices request answers (no reserved gap, no
 * skeleton), then appears in its place in the document, between «Media» and
 * «Platforms», with the standard fade-in. `prices: null` or a failed request leave no
 * block at all.
 *
 * «View history» and «Notify me if it drops» are Plus features:
 *  - Plus → the chart / the alert sheet;
 *  - free member → `/plus?source=price_history|price_alert`;
 *  - visitor or guest → the auth prompt. The requested action waits here (local state)
 *    until the prices were asked again with the new session and the plan is known: then
 *    the feature if the account is Plus, the paywall otherwise. «Continue as guest»
 *    drops it.
 */
'use client'

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { LockIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { authPromptStore, useSession } from '@/features/auth'
import { useSubscriptionState } from '@/features/subscription'
import { plusHref } from '@/lib/config/paywall'
import type { GamePriceGroup, GamePriceOffer, GamePrices } from '@/lib/domain/models'
import { fillTemplate } from '@/lib/i18n/template'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'

import { useGamePrices } from '../hooks/use-game-prices'
import { trackPriceHistoryOpened, trackStoreLinkOpened } from '../utils/analytics'
import {
  formatAmount,
  formatDiscount,
  formatInstantDay,
  formatPrice,
  formatPriceDay,
  formatUpdatedFooter,
  keyPlatformName,
  offerName,
  offerTestId,
} from '../utils/format'

import { PriceAlertDialog } from './price-alert-dialog'
import { PriceHistoryDialog } from './price-history-dialog'
import { PriceOfferContent, PriceStoreLink, type OfferRowView } from './price-offer-row'

type PlusAction = 'history' | 'alert'

const PAYWALL_SOURCE = { history: 'price_history', alert: 'price_alert' } as const

/** A second click on the same row within this window opens nothing more (§3.1). */
const REPEAT_OPEN_GUARD_MS = 1000

export function GamePrices({
  slug,
  gameId,
  gameName,
}: {
  slug: string
  gameId: string
  gameName: string
}) {
  const { prices, fresh, setAlert } = useGamePrices(slug)
  const { status } = useSession()
  const plan = useSubscriptionState().status
  const authOpen = useSyncExternalStore(
    authPromptStore.subscribe,
    authPromptStore.getSnapshot,
    authPromptStore.getServerSnapshot,
  )
  const router = useRouter()
  const [open, setOpen] = useState<PlusAction | null>(null)
  // Action a visitor or guest asked for while the auth prompt is on screen.
  const pending = useRef<PlusAction | null>(null)

  const runPlusAction = (action: PlusAction) => {
    if (action === 'history') trackPriceHistoryOpened(gameId)
    setOpen(action)
  }
  const openPaywall = (action: PlusAction) => router.push(plusHref(PAYWALL_SOURCE[action]))

  const resume = useEffectEvent((action: PlusAction) => {
    if (plan !== 'subscribed') return openPaywall(action)
    if (prices) runPlusAction(action)
  })

  // Resume (or drop) the pending action once the auth prompt settles.
  useEffect(() => {
    const action = pending.current
    if (!action) return
    if (status === 'authenticated') {
      // Wait for the prices of the new session and for its plan.
      if (!fresh || plan === 'resolving') return
      pending.current = null
      resume(action)
    } else if (!authOpen) {
      pending.current = null
    }
  }, [status, fresh, plan, authOpen])

  const requestAction = (action: PlusAction) => {
    if (plan === 'subscribed') return runPlusAction(action)
    if (status === 'authenticated') return openPaywall(action)
    pending.current = action
    authPromptStore.show()
  }

  if (!prices) return null
  return (
    <GamePricesBlock
      prices={prices}
      gameId={gameId}
      locked={plan !== 'subscribed'}
      onAction={requestAction}
      dialogs={
        <>
          <PriceHistoryDialog
            slug={slug}
            gameName={gameName}
            open={open === 'history'}
            onOpenChange={(next) => setOpen(next ? 'history' : null)}
            onPlusRequired={() => {
              setOpen(null)
              openPaywall('history')
            }}
          />
          <PriceAlertDialog
            slug={slug}
            gameId={gameId}
            gameName={gameName}
            prices={prices}
            open={open === 'alert'}
            onOpenChange={(next) => setOpen(next ? 'alert' : null)}
            onSaved={setAlert}
            onPlusRequired={() => {
              setOpen(null)
              openPaywall('alert')
            }}
          />
        </>
      }
    />
  )
}

function GamePricesBlock({
  prices,
  gameId,
  locked,
  onAction,
  dialogs,
}: {
  prices: GamePrices
  gameId: string
  locked: boolean
  onAction: (action: PlusAction) => void
  dialogs: ReactNode
}) {
  const dict = useDictionary()
  const locale = useLocale()
  const t = dict.prices
  const lastOpen = useRef<{ id: string; at: number } | null>(null)

  const guardRepeat = (id: string, event: MouseEvent<HTMLAnchorElement>): boolean => {
    const previous = lastOpen.current
    if (previous?.id === id && event.timeStamp - previous.at < REPEAT_OPEN_GUARD_MS) {
      event.preventDefault()
      return false
    }
    lastOpen.current = { id, at: event.timeStamp }
    return true
  }

  const offerView = (offer: GamePriceOffer): OfferRowView => {
    const hasDiscount = offer.discountPercent !== null && offer.discountPercent > 0
    return {
      name: offer.storeName,
      platform: offer.keyPlatform ? keyPlatformName(offer.keyPlatform) : null,
      staleDate:
        offer.priceDate < prices.lastUpdatedOn
          ? fillTemplate(t['game.prices.price_from_date'], {
              date: formatPriceDay(offer.priceDate, locale),
            })
          : null,
      price: formatPrice(offer.priceCents, locale, t, prices.currency),
      regularPrice:
        hasDiscount && offer.regularPriceCents !== null
          ? formatAmount(offer.regularPriceCents, locale, prices.currency)
          : null,
      discount: hasDiscount ? formatDiscount(offer.discountPercent ?? 0, t) : null,
      until:
        hasDiscount && offer.discountEndsAt
          ? fillTemplate(t['game.prices.discount_until'], {
              date: formatInstantDay(offer.discountEndsAt, locale),
            })
          : null,
    }
  }

  const offerLabel = (offer: GamePriceOffer, view: OfferRowView): string => {
    const store = offerName(offer, t)
    if (!view.discount || !view.regularPrice) {
      return fillTemplate(t['game.prices.a11y.offer'], { store, price: view.price })
    }
    const values = {
      store,
      price: view.price,
      regular: view.regularPrice,
      percent: offer.discountPercent ?? 0,
    }
    return offer.discountEndsAt
      ? fillTemplate(t['game.prices.a11y.offer_discount_until'], {
          ...values,
          date: formatInstantDay(offer.discountEndsAt, locale),
        })
      : fillTemplate(t['game.prices.a11y.offer_discount'], values)
  }

  const groupTitle = (group: GamePriceGroup) =>
    group.group === 'official' ? t['game.prices.group.official'] : t['game.prices.group.keys']

  const lowest = prices.lowestRecorded
  const alertLabel =
    !locked && prices.alert
      ? prices.alert.status === 'fulfilled'
        ? t['game.prices.alert.fulfilled']
        : t['game.prices.alert.active']
      : t['game.prices.alert.create']
  const historyLabel = t['game.prices.history.action']
  const lockedLabel = (action: string) => fillTemplate(t['game.prices.a11y.locked'], { action })

  return (
    <section
      aria-labelledby="game-prices-title"
      className="flex flex-col gap-4 duration-300 animate-in fade-in-50"
    >
      <h2
        id="game-prices-title"
        data-testid="label.game.prices.title"
        className="flex items-center gap-2.5 font-pixel text-lg font-semibold sm:text-xl"
      >
        <span aria-hidden className="h-5 w-1 rounded-full bg-primary" />
        {t['game.prices.title']}
      </h2>

      {prices.groups.map((group) => (
        <div key={group.group} className="flex flex-col gap-2.5">
          <h3 className="text-muted-foreground text-xs font-medium uppercase">
            {groupTitle(group)}
          </h3>
          <ul className="flex flex-col gap-2.5">
            {group.offers.map((offer) => {
              const view = offerView(offer)
              return (
                <li key={offer.offerId}>
                  <PriceStoreLink
                    href={offer.url}
                    store={offer.store}
                    label={offerLabel(offer, view)}
                    testId={`button.game.prices.offer.${offerTestId(offer.offerId)}`}
                    onOpen={(event) => {
                      if (!guardRepeat(offer.offerId, event)) return
                      trackStoreLinkOpened({
                        gameId,
                        store: offer.store,
                        storeGroup: group.group,
                        hasPrice: true,
                      })
                    }}
                  >
                    <PriceOfferContent view={view} />
                  </PriceStoreLink>
                </li>
              )
            })}
            {group.searchLinks.map((link) => {
              const label = fillTemplate(t['game.prices.search_in_store'], {
                store: link.storeName,
              })
              return (
                <li key={link.store}>
                  <PriceStoreLink
                    href={link.url}
                    store={link.store}
                    label={label}
                    testId={`button.game.prices.search.${link.store}`}
                    onOpen={(event) => {
                      if (!guardRepeat(link.store, event)) return
                      trackStoreLinkOpened({
                        gameId,
                        store: link.store,
                        storeGroup: group.group,
                        hasPrice: false,
                      })
                    }}
                  >
                    <span className="min-w-0 flex-1 text-sm font-medium wrap-anywhere">
                      {label}
                    </span>
                  </PriceStoreLink>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      {lowest ? (
        <p
          data-testid="label.game.prices.lowest"
          className="text-muted-foreground text-sm font-medium"
        >
          {fillTemplate(t['game.prices.lowest_recorded'], {
            price: formatPrice(lowest.priceCents, locale, t, prices.currency),
            store: offerName(lowest, t),
            date: formatPriceDay(lowest.date, locale, true),
          })}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          data-testid="button.game.prices.history"
          aria-label={locked ? lockedLabel(historyLabel) : undefined}
          className="h-auto min-h-8 max-w-full whitespace-normal"
          onClick={() => onAction('history')}
        >
          {locked ? <LockIcon data-icon="inline-start" className="size-3.5" /> : null}
          {historyLabel}
        </Button>
        <Button
          data-testid="button.game.prices.alert"
          aria-label={locked ? lockedLabel(alertLabel) : undefined}
          className="h-auto min-h-8 max-w-full whitespace-normal"
          onClick={() => onAction('alert')}
        >
          {locked ? <LockIcon data-icon="inline-start" className="size-3.5" /> : null}
          {alertLabel}
        </Button>
      </div>

      <div
        data-testid="label.game.prices.footer"
        className="text-muted-foreground flex flex-col gap-0.5 text-xs"
      >
        <p>{formatUpdatedFooter(prices.lastUpdatedOn, locale, t)}</p>
        <p>{t['game.prices.commission_note']}</p>
      </div>

      {dialogs}
    </section>
  )
}
