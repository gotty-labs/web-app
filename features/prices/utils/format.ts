/**
 * Prices formatters (card «Precios de juegos», §2.5 and §4.1.1). Amounts arrive in euro
 * cents and are formatted for the interface language («9,99 €» in `es`, «€9.99» in
 * `en»); 0 reads «Free». Day dates are Europe/Madrid days, whatever the device's zone:
 * «today» / «yesterday» compare against today in Madrid, and instants
 * (`discountEndsAt`) are shown as their Madrid day. Compact dates follow the Wishlist
 * format: «12 nov» this year, «12 nov 2025» otherwise.
 */
import { DateTime } from 'luxon'

import type { Dictionary, Locale } from '@/lib/i18n'
import { fillTemplate } from '@/lib/i18n/template'
import { keyPlatformSchema } from '@/lib/domain/enums'

import { KEY_PLATFORM_NAMES, PRICES_TIME_ZONE } from '../config/stores'

type PricesCopy = Dictionary['prices']

const CENTS_PER_EURO = 100

/** «9,99 €» / «€9.99», without the «Free» rule (strikethrough prices, inputs). */
export function formatAmount(cents: number, locale: Locale, currency = 'EUR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    cents / CENTS_PER_EURO,
  )
}

/** Axis amounts are whole euros: «30 €» / «€30». */
export function formatWholeAmount(cents: number, locale: Locale, currency = 'EUR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(cents / CENTS_PER_EURO)
}

/** A current price: «Free» for 0, the formatted amount otherwise. */
export function formatPrice(
  cents: number,
  locale: Locale,
  t: PricesCopy,
  currency = 'EUR',
): string {
  return cents === 0 ? t['game.prices.free'] : formatAmount(cents, locale, currency)
}

/** «−50 %» / «−50%». */
export function formatDiscount(percent: number, t: PricesCopy): string {
  return fillTemplate(t['game.prices.discount'], { percent })
}

/** A `YYYY-MM-DD` price day, as a date in Madrid. */
export function parsePriceDay(day: string): DateTime | null {
  const date = DateTime.fromISO(day, { zone: PRICES_TIME_ZONE })
  return date.isValid ? date : null
}

/** Today's day in Madrid, the reference for «today» and «yesterday». */
export function todayInMadrid(): DateTime {
  return DateTime.now().setZone(PRICES_TIME_ZONE).startOf('day')
}

/** «12 nov» this year (in Madrid), «12 nov 2025» otherwise, or always with the year. */
function formatCompact(date: DateTime, locale: Locale, withYear: boolean): string {
  const showYear = withYear || date.year !== todayInMadrid().year
  return date
    .setLocale(locale)
    .toLocaleString(
      showYear
        ? { day: 'numeric', month: 'short', year: 'numeric' }
        : { day: 'numeric', month: 'short' },
    )
    .replace('.', '')
}

/** A price day in the compact format; empty when unparseable. */
export function formatPriceDay(day: string, locale: Locale, withYear = false): string {
  const date = parsePriceDay(day)
  return date ? formatCompact(date, locale, withYear) : ''
}

/** An ISO instant shown as its Madrid day (offer end dates). */
export function formatInstantDay(iso: string, locale: Locale): string {
  const date = DateTime.fromISO(iso, { zone: 'utc' })
  return date.isValid ? formatCompact(date.setZone(PRICES_TIME_ZONE), locale, false) : ''
}

/** «Prices for Spain · Updated today / yesterday / on 9 nov». */
export function formatUpdatedFooter(day: string, locale: Locale, t: PricesCopy): string {
  const date = parsePriceDay(day)?.startOf('day')
  const today = todayInMadrid()
  if (date && date.hasSame(today, 'day')) return t['game.prices.footer.today']
  if (date && date.hasSame(today.minus({ days: 1 }), 'day')) {
    return t['game.prices.footer.yesterday']
  }
  return fillTemplate(t['game.prices.footer.date'], { date: formatPriceDay(day, locale) })
}

/** «Steam» for a known key platform; the raw value for one the web does not know. */
export function keyPlatformName(keyPlatform: string): string {
  const known = keyPlatformSchema.safeParse(keyPlatform)
  return known.success ? KEY_PLATFORM_NAMES[known.data] : keyPlatform
}

/** «PlayStation Store», or «Eneba (Steam)» for a key offer. */
export function offerName(
  offer: { storeName: string; keyPlatform: string | null },
  t: PricesCopy,
): string {
  if (!offer.keyPlatform) return offer.storeName
  return fillTemplate(t['game.prices.store_with_platform'], {
    store: offer.storeName,
    platform: keyPlatformName(offer.keyPlatform),
  })
}

/** `<offerId>` in test ids: `:` becomes `_` (`eneba:steam` → `eneba_steam`). */
export function offerTestId(offerId: string): string {
  return offerId.replaceAll(':', '_')
}
