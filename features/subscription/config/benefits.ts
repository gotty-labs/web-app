/**
 * «What's included» list. Extensible: each paid benefit adds one entry (icon + its two
 * copy keys) when its own card ships. This card ships only «No ads».
 */
import { MegaphoneOffIcon, type LucideIcon } from 'lucide-react'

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
]
