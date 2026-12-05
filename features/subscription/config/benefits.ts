/**
 * «What's included» list. Extensible: each paid benefit adds one entry (icon + its two
 * copy keys) when its own card ships: «No ads» and, from the prices card, price history
 * and price-drop alerts.
 */
import { MegaphoneOffIcon, TagIcon, type LucideIcon } from 'lucide-react'

import type { Dictionary } from '@/lib/i18n'

type PlusCopyKey = keyof Dictionary['plus']

export interface PlusBenefit {
  id: string
  icon: LucideIcon
  titleKey: PlusCopyKey
  descriptionKey: PlusCopyKey
}

export const PLUS_BENEFITS: readonly PlusBenefit[] = [
  {
    id: 'no-ads',
    icon: MegaphoneOffIcon,
    titleKey: 'plus.benefit.no-ads.title',
    descriptionKey: 'plus.benefit.no-ads.description',
  },
  {
    id: 'price-tracking',
    icon: TagIcon,
    titleKey: 'paywall.benefit.price_tracking',
    descriptionKey: 'paywall.benefit.price_tracking.description',
  },
]
