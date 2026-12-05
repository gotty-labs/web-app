/**
 * Store tile (Moki `PriceStoreIcon`): the store's monogram on a secondary square, or the
 * generic store icon for a store the web does not know (§3.1). Decorative: the row's
 * accessible name already says the store.
 */
import { StoreIcon } from 'lucide-react'

import { priceStoreSchema } from '@/lib/domain/enums'
import { cn } from '@/lib/utils'

import { STORE_MONOGRAMS } from '../config/stores'

export function PriceStoreIcon({ store, size = 'md' }: { store: string; size?: 'md' | 'sm' }) {
  const known = priceStoreSchema.safeParse(store)
  return (
    <span
      aria-hidden
      className={cn(
        'bg-secondary text-foreground flex shrink-0 items-center justify-center rounded-sm font-heading font-bold',
        size === 'md' ? 'size-8 text-xs/4' : 'size-7 text-micro/4',
      )}
    >
      {known.success ? STORE_MONOGRAMS[known.data] : <StoreIcon className="size-4" />}
    </span>
  )
}
