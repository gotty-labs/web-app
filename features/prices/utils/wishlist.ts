/** Wishlist sign price (§2.11): «9,99 €» or «Free», plus «−50 %» when that offer is on sale. */
import type { GameLibraryPrice } from '@/lib/domain/models'
import type { Dictionary, Locale } from '@/lib/i18n'

import { formatDiscount, formatPrice } from './format'

export interface WishlistPriceView {
  price: string
  discount: string | null
}

export function wishlistPriceView(
  price: GameLibraryPrice | null,
  locale: Locale,
  dict: Dictionary,
): WishlistPriceView | null {
  if (!price) return null
  const t = dict.prices
  return {
    price: formatPrice(price.priceCents, locale, t, price.currency),
    discount: price.discountPercent ? formatDiscount(price.discountPercent, t) : null,
  }
}
