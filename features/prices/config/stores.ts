/**
 * What the web knows about each price store: the monogram its row tile shows (Moki
 * `PriceStoreIcon`) and the names of key platforms. A store missing here still renders,
 * with the name the backend sends and the generic store icon (§3.1).
 */
import type { KeyPlatform, PriceStore } from '@/lib/domain/enums'

export const STORE_MONOGRAMS: Record<PriceStore, string> = {
  steam: 'S',
  playstation_store: 'PS',
  microsoft_store: 'MS',
  nintendo_eshop: 'N',
  eneba: 'E',
  kinguin: 'K',
  instant_gaming: 'IG',
}

/** Key platform names are brand names: identical in every language (§4.1.1). */
export const KEY_PLATFORM_NAMES: Record<KeyPlatform, string> = {
  steam: 'Steam',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  nintendo: 'Nintendo',
}

/** Prices are Spanish prices: «today», «yesterday» and day dates use this zone (§4.1.1). */
export const PRICES_TIME_ZONE = 'Europe/Madrid'
