/**
 * Price alert sheet helpers (card «Precios», §2.7): the offers it lists and the amount
 * field. Pure functions, so the rules are tested without rendering.
 */
import type { GamePrices } from '@/lib/domain/models'
import type { Locale } from '@/lib/i18n'

export interface AlertOfferOption {
  offerId: string
  store: string
  storeName: string
  keyPlatform: string | null
  /** Current price, or null («No price right now»). */
  priceCents: number | null
  initiallyOn: boolean
}

/**
 * Create: the block's offers, official ones on (key ones on only when there is no
 * official offer). Edit: the block's offers plus the saved ones it no longer returns;
 * exactly the saved ones are on.
 */
export function alertOffers(prices: GamePrices): AlertOfferOption[] {
  const alert = prices.alert
  const saved = new Set(alert?.offers.map((offer) => offer.offerId) ?? [])
  const hasOfficial = prices.groups.some(
    (group) => group.group === 'official' && group.offers.length > 0,
  )
  const options: AlertOfferOption[] = prices.groups.flatMap((group) =>
    group.offers.map((offer) => ({
      offerId: offer.offerId,
      store: offer.store,
      storeName: offer.storeName,
      keyPlatform: offer.keyPlatform,
      priceCents: offer.priceCents,
      initiallyOn: alert ? saved.has(offer.offerId) : group.group === 'official' || !hasOfficial,
    })),
  )
  const listed = new Set(options.map((option) => option.offerId))
  for (const offer of alert?.offers ?? []) {
    if (listed.has(offer.offerId)) continue
    options.push({
      offerId: offer.offerId,
      store: offer.store,
      storeName: offer.storeName,
      keyPlatform: offer.keyPlatform,
      priceCents: offer.priceCents,
      initiallyOn: true,
    })
  }
  return options
}

const AMOUNT_PATTERN = /^(\d{1,5})(?:[.,](\d{0,2}))?$/

/** «9,99» / «19.5» → cents; null when it is not an amount with up to 2 decimals. */
export function parseAmountInput(value: string): number | null {
  const match = AMOUNT_PATTERN.exec(value.trim())
  if (!match) return null
  const [, euros, decimals = ''] = match
  return Number(euros) * 100 + Number(decimals.padEnd(2, '0'))
}

/** Cents as the field shows them: «9,99» in `es`, «9.99» in `en`. */
export function centsToAmountInput(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(cents / 100)
}
