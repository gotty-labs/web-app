/**
 * Prices analytics (§2.13): names and properties identical on iOS, Android and web.
 * Sent through the shared tracker, so they respect the analytics consent. No event
 * carries the store URL, amounts or personal data; a failed action sends nothing.
 */
import { track } from '@/lib/analytics'
import type { PriceAlertCondition, PriceStoreGroup } from '@/lib/domain/enums'

export function trackStoreLinkOpened(properties: {
  gameId: string
  store: string
  storeGroup: PriceStoreGroup
  hasPrice: boolean
}): void {
  track({
    name: 'store_link_opened',
    properties: {
      game_id: properties.gameId,
      store: properties.store,
      store_group: properties.storeGroup,
      has_price: properties.hasPrice,
    },
  })
}

export function trackPriceHistoryOpened(gameId: string): void {
  track({ name: 'price_history_opened', properties: { game_id: gameId } })
}

export function trackPriceAlertCreated(
  gameId: string,
  condition: PriceAlertCondition,
  storesCount: number,
): void {
  track({
    name: 'price_alert_created',
    properties: { game_id: gameId, condition, stores_count: storesCount },
  })
}

export function trackPriceAlertDeleted(
  gameId: string,
  source: 'game_detail' | 'alerts_list',
): void {
  track({ name: 'price_alert_deleted', properties: { game_id: gameId, source } })
}
