/**
 * «{n} months free» tag of the annual plan: how many monthly payments an annual
 * subscriber saves versus twelve months of the monthly plan.
 *
 *   n = 12 − (annual ÷ monthly), rounded DOWN with a tolerance of a tenth of a month
 *
 * so 3.986 → 4 and 3.5 → 3. Only the amounts RevenueCat serves are used (micro-units, so
 * the division is exact); no number is hard-coded. No tag (`null`) when either price is
 * missing, the currencies differ, or the result is below one month.
 */
import { MONTHS_PER_YEAR, SAVINGS_MONTHS_TOLERANCE } from '../config/subscription'

export interface PriceAmount {
  amountMicros: number | null
  currency: string | null
}

export function freeMonths(
  monthly: PriceAmount | null | undefined,
  annual: PriceAmount | null | undefined,
): number | null {
  if (!monthly || !annual) return null
  if (!monthly.amountMicros || annual.amountMicros === null) return null
  if (!monthly.currency || monthly.currency !== annual.currency) return null

  const saved = MONTHS_PER_YEAR - annual.amountMicros / monthly.amountMicros
  const months = Math.floor(saved + SAVINGS_MONTHS_TOLERANCE)
  return months >= 1 ? months : null
}
