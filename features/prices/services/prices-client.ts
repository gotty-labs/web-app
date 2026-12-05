/**
 * Game prices clients (card «Precios de juegos: histórico y alertas», §4.1).
 *
 *  - `getPublicGamePrices`: the detail's block. Every visitor asks it from the browser
 *    after hydration. With a browser session (guest or member) it goes through
 *    `authedRequest`, so «My consoles», the Plus state and the alert apply; without one
 *    it goes out with no session header, and no guest session is ever created for it.
 *    A session that can no longer be refreshed falls back to that same anonymous ask.
 *    Never cached.
 *  - History, alerts and the alert list are Plus-only: any `403` means «requires Gotty
 *    Plus» (see `isPlusRequired`).
 */
import { authedRequest, SessionExpiredError, sessionStore } from '@/features/auth'
import { apiRequest } from '@/lib/api/client'
import { ApiException, voidDataSchema } from '@/lib/api/envelope'
import type { GtLanguage } from '@/lib/domain/enums'
import {
  notificationSettingInputSchema,
  upsertPriceAlertInputSchema,
  type UpsertPriceAlertInput,
} from '@/lib/domain/inputs'
import {
  gamePriceHistorySchema,
  gamePublicPricesSchema,
  priceAlertsPageSchema,
  priceAlertUpsertSchema,
  type GamePriceHistory,
  type GamePrices,
  type PriceAlert,
  type PriceAlertsPage,
} from '@/lib/domain/models'

const encode = (slug: string) => encodeURIComponent(slug)

/** The block's data for whoever is browsing; `null` means no block. */
export async function getPublicGamePrices(
  slug: string,
  language: GtLanguage,
  signal?: AbortSignal,
): Promise<GamePrices | null> {
  const request = {
    method: 'GET' as const,
    path: `/game/public/${encode(slug)}/prices`,
    cache: 'no-store' as const,
    language,
    signal,
    schema: gamePublicPricesSchema,
  }
  if (!sessionStore.getAccessToken()) return (await apiRequest(request)).prices
  try {
    return (await authedRequest(request)).prices
  } catch (error) {
    // A session that can no longer be refreshed still sees the visitor's block.
    if (error instanceof SessionExpiredError) return (await apiRequest(request)).prices
    throw error
  }
}

/** Full price history of the offers the member sees (Plus). */
export function getGamePriceHistory(slug: string): Promise<GamePriceHistory> {
  return authedRequest({
    method: 'GET',
    path: `/game/${encode(slug)}/prices/history`,
    cache: 'no-store',
    schema: gamePriceHistorySchema,
  })
}

/**
 * Creates or replaces the member's alert on that game (Plus). `created` says whether
 * the game had no alert before (the `price_alert_created` event).
 */
export async function upsertPriceAlert(
  slug: string,
  input: UpsertPriceAlertInput,
  language: GtLanguage,
): Promise<{ alert: PriceAlert; created: boolean }> {
  const { created, ...alert } = await authedRequest({
    method: 'PUT',
    path: `/game/${encode(slug)}/price-alert`,
    body: upsertPriceAlertInputSchema.parse(input),
    language,
    schema: priceAlertUpsertSchema,
  })
  return { alert, created }
}

/** Deletes the member's alert on that game (Plus). Idempotent. */
export async function deletePriceAlert(slug: string): Promise<void> {
  await authedRequest({
    method: 'DELETE',
    path: `/game/${encode(slug)}/price-alert`,
    schema: voidDataSchema,
  })
}

/** One page of the member's alerts, most recently changed first (Plus). */
export function getPriceAlerts(language: GtLanguage, cursor?: string): Promise<PriceAlertsPage> {
  return authedRequest({
    method: 'GET',
    path: '/profile/price-alerts',
    query: { cursor },
    cache: 'no-store',
    language,
    schema: priceAlertsPageSchema,
  })
}

/** Turns the «Price drop» e-mail on or off for the account. */
export async function setPriceAlertEmail(enabled: boolean): Promise<void> {
  await authedRequest({
    method: 'PATCH',
    path: '/profile/notification-settings',
    body: notificationSettingInputSchema.parse({ type: 'PRICE_ALERT', channel: 'EMAIL', enabled }),
    schema: notificationSettingInputSchema,
  })
}

/** Plus-only endpoints answer any `403` when the account is no longer Plus (§4.1.1). */
export function isPlusRequired(error: unknown): boolean {
  return error instanceof ApiException && error.status === 403
}
