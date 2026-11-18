/**
 * Paid-plan formatters. Dates: day, month and year in the browser language (Luxon).
 * Prices: the numeric amount + ISO currency RevenueCat serves, formatted for the
 * browser language; the SDK's own string is the fallback when no amount is served.
 */
import { DateTime } from 'luxon'

import type { PlanOption } from '../services/revenuecat-client'

function browserLocales(): string[] | undefined {
  if (typeof navigator === 'undefined') return undefined
  return navigator.languages?.length ? [...navigator.languages] : [navigator.language]
}

export function formatPlanPrice(option: PlanOption): string {
  if (option.amountMicros === null || !option.currency) return option.fallbackPrice
  try {
    return new Intl.NumberFormat(browserLocales(), {
      style: 'currency',
      currency: option.currency,
    }).format(option.amountMicros / 1_000_000)
  } catch {
    return option.fallbackPrice
  }
}

/** «12 de noviembre de 2027» / «November 12, 2027»; empty when unparseable. */
export function formatSubscriptionDate(iso: string | null, locale: string): string {
  if (!iso) return ''
  const date = DateTime.fromISO(iso)
  return date.isValid ? date.setLocale(locale).toLocaleString(DateTime.DATE_FULL) : ''
}
