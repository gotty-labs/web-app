/**
 * Paid-plan («Gotty Plus») client constants. Products, prices, currencies and periods
 * are NEVER here: they always come from RevenueCat for the signed-in account.
 */
import { Duration } from 'luxon'

/** Last known plan state, tied to the account (cleared on sign-out). */
export const SUBSCRIPTION_STORAGE_KEY = 'gt:subscription'

/** Web activation after a completed checkout: poll the backend every 3s, for at most 60s. */
export const ACTIVATION_POLL_INTERVAL = Duration.fromObject({ seconds: 3 })
export const ACTIVATION_TIMEOUT = Duration.fromObject({ seconds: 60 })

/**
 * Savings tag tolerance: a tenth of a month, because prices ending in ,99 never divide
 * into whole months (4,99 € vs 39,99 € → 3,986 → «4 months free»).
 */
export const SAVINGS_MONTHS_TOLERANCE = 0.1
export const MONTHS_PER_YEAR = 12
