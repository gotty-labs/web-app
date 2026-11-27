/**
 * Showcase shelves (Moki `LibraryShelf/web`, `LibraryShelfRow/web`, `Shelf/web · balda
 * grafito`). A shelf band is: a line of boxes resting on a graphite plank (surface,
 * front edge, cast shadow) and a line of signs hanging from the edge, one per box. No
 * wall or light behind the boxes: they stand on the page background.
 *
 * Layouts:
 *  - `ScrollingShelf` (below `lg`, and Wishlist rows there): one band that scrolls
 *    sideways, edge to edge; it can page more games at the end of the row.
 *  - `FittedShelf` (Library shelves from `lg`): one band with the boxes that fit, max 6.
 *  - `StackedShelves` («See all», lists, Wishlist from `lg`): bands of as many boxes as
 *    fit (at least 3, at most 6), shrinking the box only when 3 do not fit.
 */
'use client'

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import type { GameLibrary } from '@/lib/domain/models'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { useShelfMetrics } from '../hooks/use-shelf-metrics'
import { shelfTestId, type ShelfGroup } from '../utils/library-showcase'

/** Most boxes a shelf shows across, on any width (card 2.3 and 2.6). */
export const MAX_BOXES_PER_SHELF = 6
/** Fewest boxes a stacked shelf shows across (card 2.12). */
const MIN_BOXES_PER_STACKED_SHELF = 3

/** Box width and gap as CSS variables every box and sign of a band reads. */
const shelfVars =
  '[--shelf-box-w:var(--spacing-shelf-box-compact)] [--shelf-gap:var(--spacing-shelf-gap-compact)] lg:[--shelf-box-w:var(--spacing-shelf-box)] lg:[--shelf-gap:var(--spacing-shelf-gap)]'

export interface ShelfItem {
  game: GameLibrary
  box: ReactNode
  sign: ReactNode
}

/** Invisible probes the metrics hook measures (token box width and gap, in px). */
function ShelfProbes() {
  return (
    <div aria-hidden className="pointer-events-none invisible absolute h-0 overflow-hidden">
      <div data-shelf-probe="box" className="w-shelf-box-compact lg:w-shelf-box" />
      <div data-shelf-probe="gap" className="w-shelf-gap-compact lg:w-shelf-gap" />
    </div>
  )
}

function ShelfBand({
  items,
  trailing,
  inset,
  style,
}: {
  items: ShelfItem[]
  /** Extra box-line content after the boxes (skeleton boxes, a paging sentinel). */
  trailing?: { box?: ReactNode; sign?: ReactNode }
  /** Horizontal padding of the box and sign lines (the plank spans the full width). */
  inset?: string
  style?: CSSProperties
}) {
  return (
    <div className="relative flex flex-col pb-3" style={style}>
      <div className={cn('relative z-10 flex items-end gap-(--shelf-gap) pt-2', inset)}>
        {items.map((item) => (
          <div key={item.game.id} className="flex shrink-0">
            {item.box}
          </div>
        ))}
        {trailing?.box}
      </div>
      <div aria-hidden className="relative -mt-shelf-overlap">
        <div className="shelf-surface h-shelf-surface" />
        <div className="shelf-edge h-shelf-edge-compact lg:h-shelf-edge rounded-b-sm" />
        <div className="shelf-cast absolute inset-x-0 top-full h-shelf-cast" />
      </div>
      <div className={cn('relative z-10 -mt-shelf-overlap flex items-start gap-(--shelf-gap)', inset)}>
        {items.map((item) => (
          <div key={item.game.id} className="flex shrink-0">
            {item.sign}
          </div>
        ))}
        {trailing?.sign}
      </div>
    </div>
  )
}

/** Skeleton box and sign (Moki `ShelfGameBox/web · esqueleto`, `ShelfSign/web · esqueleto`). */
export function shelfSkeletonItem(): { box: ReactNode; sign: ReactNode } {
  return {
    box: (
      <Skeleton className="aspect-shelf-box w-(--shelf-box-w) shrink-0 rounded-l-xs rounded-r-sm" />
    ),
    sign: (
      <div className="flex w-(--shelf-box-w) shrink-0 flex-col">
        <div className="px-shelf-thread-inset-compact lg:px-shelf-thread-inset flex h-shelf-thread justify-between">
          <span className="shelf-thread w-px opacity-55" />
          <span className="shelf-thread w-px opacity-55" />
        </div>
        <div className="bg-card shadow-shelf-sign flex flex-col gap-2 rounded-md p-2.5">
          <Skeleton className="h-3.5 w-3/4 rounded-sm" />
          <Skeleton className="h-3 w-2/5 rounded-sm" />
        </div>
      </div>
    ),
  }
}

function skeletonTrailing(count: number) {
  const items = Array.from({ length: count }, (_, index) => ({ index, ...shelfSkeletonItem() }))
  return {
    box: items.map(({ index, box }) => (
      <div key={`skeleton-${index}`} className="flex shrink-0">
        {box}
      </div>
    )),
    sign: items.map(({ index, sign }) => (
      <div key={`skeleton-${index}`} className="flex shrink-0">
        {sign}
      </div>
    )),
  }
}

/** Section header of a shelf (Moki `ShelfSectionHeader/web`). */
export function ShelfSectionHeader({
  group,
  title,
  total,
  accentClass,
  onSeeAll,
}: {
  group: ShelfGroup
  title: string
  total?: number
  accentClass: string
  onSeeAll?: () => void
}) {
  const t = useDictionary().app.library

  return (
    <div className="flex min-h-9 items-center gap-2">
      <span aria-hidden className={cn('h-5 w-1 shrink-0 rounded-full', accentClass)} />
      <h2
        data-testid={`label.library.shelf.${shelfTestId(group)}`}
        className="font-pixel text-display-small font-semibold"
      >
        {title}
      </h2>
      <span className="text-muted-foreground min-w-0 flex-1 text-sm font-semibold tabular-nums">
        {total ?? null}
      </span>
      {onSeeAll ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          data-testid={`button.library.shelf.${shelfTestId(group)}.see_all`}
          onClick={onSeeAll}
          className="shrink-0"
        >
          {t.seeAll}
        </Button>
      ) : null}
    </div>
  )
}

/** Calls `onReach` when `target` scrolls near the end of its scroll `root`. */
function useReachEnd(
  root: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  enabled: boolean,
  onReach: () => void,
) {
  const onReachRef = useRef(onReach)
  useEffect(() => {
    onReachRef.current = onReach
  })
  useEffect(() => {
    if (!enabled || !target.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onReachRef.current()
      },
      { root: root.current, rootMargin: '0px 400px 400px 0px' },
    )
    observer.observe(target.current)
    return () => observer.disconnect()
  }, [enabled, root, target])
}

export interface ShelfPaging {
  hasMore: boolean
  loading: boolean
  error: boolean
  loadMore: () => void
}

/** Page-end feedback: spinner while loading, error with «Retry» when it failed. */
export function ShelfPagingFooter({ paging }: { paging: ShelfPaging }) {
  const dict = useDictionary()
  if (paging.error) {
    return (
      <Alert variant="destructive" className="px-3.75 py-2.75">
        <AlertTitle>{dict.app.library.loadError}</AlertTitle>
        <AlertDescription>
          <Button
            variant="outline"
            className="text-foreground"
            data-testid="button.library.retry"
            onClick={paging.loadMore}
          >
            {dict.app.actions.retry}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  if (paging.loading) {
    return (
      <div className="flex justify-center py-4">
        <Spinner className="text-primary size-6" />
      </div>
    )
  }
  return null
}

/** One sideways-scrolling band, edge to edge of the page padding. */
export function ScrollingShelf({
  items,
  paging,
  skeletons = 0,
}: {
  items: ShelfItem[]
  /** Wishlist rows page inside the shelf; Library rows show their first page only. */
  paging?: ShelfPaging
  skeletons?: number
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLSpanElement>(null)
  const canPage = !!paging && paging.hasMore && !paging.loading && !paging.error
  useReachEnd(scrollRef, endRef, canPage, () => paging?.loadMore())

  const loadingMore = !!paging?.loading && items.length > 0
  const trailing = skeletons > 0 || loadingMore ? skeletonTrailing(skeletons || 1) : undefined

  return (
    <div className={shelfVars}>
      <div
        ref={scrollRef}
        className="-mx-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:-mx-6 [&::-webkit-scrollbar]:hidden"
      >
        <div className="relative w-max min-w-full">
          <ShelfBand
            items={items}
            inset="px-4 md:px-6"
            trailing={{
              box: (
                <>
                  {trailing?.box}
                  {paging?.hasMore ? <span ref={endRef} aria-hidden className="w-px shrink-0 self-stretch" /> : null}
                </>
              ),
              sign: trailing?.sign,
            }}
          />
        </div>
      </div>
      {paging?.error ? <ShelfPagingFooter paging={paging} /> : null}
    </div>
  )
}

/**
 * One band with as many boxes as fit (max 6). Reports how many it shows so the header
 * can offer «See all» when the group has more.
 */
export function FittedShelf({
  items,
  skeletons = 0,
  onVisibleCount,
}: {
  items: ShelfItem[]
  skeletons?: number
  onVisibleCount?: (count: number) => void
}) {
  const { ref, metrics } = useShelfMetrics()
  const visible = Math.min(MAX_BOXES_PER_SHELF, metrics?.fit ?? MIN_BOXES_PER_STACKED_SHELF)

  useEffect(() => {
    if (metrics) onVisibleCount?.(visible)
  }, [metrics, visible, onVisibleCount])

  const shown = items.slice(0, visible)
  const missing = Math.min(skeletons, Math.max(0, visible - shown.length))

  return (
    <div ref={ref} className={cn('relative overflow-hidden', shelfVars)}>
      <ShelfProbes />
      <ShelfBand items={shown} trailing={missing > 0 ? skeletonTrailing(missing) : undefined} />
    </div>
  )
}

/** Stacked bands with as many boxes per band as fit (3 to 6). */
export function StackedShelves({
  items,
  paging,
  skeletonRows = 0,
}: {
  items: ShelfItem[]
  paging?: ShelfPaging
  skeletonRows?: number
}) {
  const { ref, metrics } = useShelfMetrics()
  const endRef = useRef<HTMLDivElement>(null)
  const perRow = Math.min(
    MAX_BOXES_PER_SHELF,
    Math.max(MIN_BOXES_PER_STACKED_SHELF, metrics?.fit ?? MIN_BOXES_PER_STACKED_SHELF),
  )
  // When the minimum of 3 does not fit at the token sizes, the gap gives way first
  // (Moki «balda de 3» spreads 112px boxes with `space-between`: 11px gaps at 390px);
  // the box only shrinks if 3 do not fit even without a gap. A fixed gap (instead of
  // `space-between`) keeps a short last row aligned to the columns above.
  const style = useMemo(() => {
    if (!metrics || perRow * metrics.box + metrics.gap * (perRow - 1) <= metrics.width) {
      return undefined
    }
    const gap = Math.max(0, (metrics.width - perRow * metrics.box) / (perRow - 1))
    const box = Math.min(metrics.box, (metrics.width - gap * (perRow - 1)) / perRow)
    return { '--shelf-gap': `${gap}px`, '--shelf-box-w': `${box}px` } as CSSProperties
  }, [metrics, perRow])

  const rows: ShelfItem[][] = []
  for (let index = 0; index < items.length; index += perRow) {
    rows.push(items.slice(index, index + perRow))
  }

  const canPage = !!paging && paging.hasMore && !paging.loading && !paging.error
  const viewportRef = useRef<HTMLElement | null>(null)
  useReachEnd(viewportRef, endRef, canPage, () => paging?.loadMore())

  const loadingMore = !!paging?.loading && items.length > 0
  const skeletonBands = items.length === 0 ? skeletonRows : loadingMore ? 1 : 0
  const lastRowSpace = rows.length > 0 ? perRow - rows[rows.length - 1].length : 0

  return (
    <div
      ref={ref}
      className={cn(
        'relative flex flex-col gap-shelf-stack-compact lg:gap-shelf-stack',
        shelfVars,
      )}
    >
      <ShelfProbes />
      {rows.map((row, index) => (
        <ShelfBand
          key={row[0]?.game.id ?? index}
          items={row}
          style={style}
          trailing={
            loadingMore && index === rows.length - 1 && lastRowSpace > 0
              ? skeletonTrailing(lastRowSpace)
              : undefined
          }
        />
      ))}
      {Array.from({
        length: loadingMore && lastRowSpace > 0 ? 0 : skeletonBands,
      }).map((_, index) => (
        <ShelfBand key={`skeleton-band-${index}`} items={[]} style={style} trailing={skeletonTrailing(perRow)} />
      ))}
      {paging?.hasMore ? <div ref={endRef} aria-hidden className="h-px" /> : null}
      {paging?.error ? <ShelfPagingFooter paging={paging} /> : null}
    </div>
  )
}
