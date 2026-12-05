/**
 * One store row of the «Prices» block (Moki `PriceOfferRow/web`): a link to the store
 * in a new tab, read as a single element by screen readers. The store name grows and
 * wraps; the current price never shrinks. Regular price, discount and end date sit on a
 * second line aligned with the price, and with enlarged text the row stacks (store on
 * top, prices below) before anything is clipped.
 */
'use client'

import type { MouseEvent, ReactNode } from 'react'
import { ExternalLinkIcon } from 'lucide-react'

import { PriceStoreIcon } from './price-store-icon'

export function PriceStoreLink({
  href,
  store,
  label,
  testId,
  onOpen,
  children,
}: {
  href: string
  store: string
  label: string
  testId: string
  onOpen: (event: MouseEvent<HTMLAnchorElement>) => void
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={label}
      data-testid={testId}
      onClick={onOpen}
      className="bg-card ring-border hover:bg-muted focus-visible:ring-ring/50 flex min-h-14 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 ring-1 transition-colors outline-none focus-visible:ring-3"
    >
      <PriceStoreIcon store={store} />
      {children}
      <ExternalLinkIcon aria-hidden className="text-muted-foreground size-3.5 shrink-0" />
    </a>
  )
}

export interface OfferRowView {
  name: string
  /** Key platform of a key offer, e.g. «Steam». */
  platform: string | null
  /** «Price from 9 nov» when the price is not from the latest pass. */
  staleDate: string | null
  price: string
  regularPrice: string | null
  discount: string | null
  until: string | null
}

export function PriceOfferContent({ view }: { view: OfferRowView }) {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="flex min-w-[min(100%,9rem)] flex-1 flex-col">
        <span className="text-sm font-medium wrap-anywhere line-clamp-2">{view.name}</span>
        {view.platform ? (
          <span className="text-muted-foreground text-xs">{view.platform}</span>
        ) : null}
        {view.staleDate ? (
          <span className="text-muted-foreground text-xs">{view.staleDate}</span>
        ) : null}
      </span>
      <span className="ml-auto flex max-w-full flex-col items-end">
        <span className="text-sm font-bold whitespace-nowrap">{view.price}</span>
        {view.discount ? (
          <span className="flex flex-wrap justify-end gap-x-1.5 text-xs">
            {view.regularPrice ? (
              <span className="text-muted-foreground whitespace-nowrap line-through">
                {view.regularPrice}
              </span>
            ) : null}
            <span className="text-progress-completed font-semibold whitespace-nowrap">
              {view.discount}
            </span>
            {view.until ? (
              <span className="text-muted-foreground whitespace-nowrap">{view.until}</span>
            ) : null}
          </span>
        ) : null}
      </span>
    </span>
  )
}
