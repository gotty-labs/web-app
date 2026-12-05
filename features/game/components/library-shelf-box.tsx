/**
 * One game on a showcase shelf (Moki `ShelfGame/web`): the box — its cover as a case,
 * with spine, gloss and the pendants hanging from its top edge — and, rendered by the
 * shelf under the plank, its sign (`LibraryShelfSign`).
 *
 * The box is the only interactive element: a button that opens the detail sheet and
 * whose accessible name carries name, state and the consoles hanging from it. Its width
 * comes from the shelf (`--shelf-box-w`); the height follows the case's aspect ratio.
 */
'use client'

import { StarIcon, TrophyIcon } from 'lucide-react'

import { AppImage } from '@/components/app-image'
import { wishlistPriceView } from '@/features/prices'
import type { GameLibrary } from '@/lib/domain/models'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { getGameCover } from '../config/images'
import { formatCount, formatRating } from '../utils/format'
import { progressFigures, type BoxPendants } from '../utils/library-showcase'

import { LibraryShelfPendants } from './library-shelf-pendants'

export function LibraryShelfBox({
  game,
  mode,
  pendants,
  label,
  onOpen,
}: {
  game: GameLibrary
  mode: 'library' | 'whitelist'
  pendants: BoxPendants
  label: string
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      data-testid={`button.library.box.${game.id}`}
      data-library-box={game.id}
      aria-label={label}
      onClick={onOpen}
      className="focus-visible:ring-ring/50 relative block aspect-shelf-box w-(--shelf-box-w) shrink-0 cursor-pointer rounded-l-xs rounded-r-sm outline-none focus-visible:ring-3"
    >
      <span className="bg-card shadow-shelf-box-compact lg:shadow-shelf-box absolute inset-0 overflow-clip rounded-l-xs rounded-r-sm">
        <AppImage
          src={getGameCover(game.cover)}
          alt=""
          fill
          sizes="(max-width: 1023px) 7rem, 10rem"
          wrapperClassName="absolute inset-0"
          className="object-cover"
        />
        <span className="shelf-spine w-shelf-spine-compact lg:w-shelf-spine absolute inset-y-0 left-0" />
        <span className="shelf-gloss absolute inset-0" />
      </span>
      <LibraryShelfPendants game={game} mode={mode} pendants={pendants} />
    </button>
  )
}

/** The sign hanging from the plank's edge under a box (Moki `ShelfSign/web`). */
export function LibraryShelfSign({
  game,
  mode,
  showProgress,
}: {
  game: GameLibrary
  mode: 'library' | 'whitelist'
  /** Playing shelf, or a list showing an in-progress / blocked game. */
  showProgress: boolean
}) {
  const locale = useLocale()
  const dict = useDictionary()
  const rating = game.rating?.value
  const achievements = mode === 'library' ? game.achievedAchievementsCount : 0
  // Lowest current price, Wishlist only (the backend sends `null` in Library mode).
  const price = mode === 'whitelist' ? wishlistPriceView(game.price, locale, dict) : null
  const percent = showProgress ? progressFigures(game).percent : undefined

  return (
    // Visual twin of the box, whose accessible name already says all this.
    <div aria-hidden className="flex w-(--shelf-box-w) shrink-0 flex-col">
      <div className="px-shelf-thread-inset-compact lg:px-shelf-thread-inset flex h-shelf-thread justify-between">
        <span className="shelf-thread w-px" />
        <span className="shelf-thread w-px" />
      </div>
      <div className="bg-card shadow-shelf-sign flex flex-col gap-1 rounded-md p-2 lg:gap-1.5 lg:p-2.5">
        <p className="h-shelf-sign-title-compact lg:h-shelf-sign-title line-clamp-2 text-xs/4 font-semibold lg:text-sm/4.5">
          {game.name}
        </p>
        {rating != null || achievements > 0 ? (
          <p className="text-muted-foreground flex h-5 items-center gap-2 text-xs lg:h-4 font-medium lg:gap-2.5">
            {rating != null ? (
              <span className="flex items-center gap-0.75">
                <StarIcon className="fill-warning text-warning size-3" />
                {formatRating(rating, locale)}
              </span>
            ) : null}
            {achievements > 0 ? (
              <span className="flex items-center gap-0.75">
                <TrophyIcon className="size-3" />
                {formatCount(achievements, locale)}
              </span>
            ) : null}
          </p>
        ) : null}
        {percent !== undefined ? (
          <span className="bg-muted flex h-1 overflow-hidden rounded-full">
            <span
              className={cn(
                'h-full rounded-full',
                game.progress.state === 'BLOCKED' ? 'bg-progress-blocked' : 'bg-progress-in-progress',
              )}
              style={{ width: `${percent}%` }}
            />
          </span>
        ) : null}
        {price ? (
          <p
            data-testid={`label.library.wishlist.price.${game.slug ?? game.id}`}
            className="flex flex-wrap items-baseline gap-x-1.5 text-xs/4 lg:text-sm/5"
          >
            <span className="font-bold whitespace-nowrap">{price.price}</span>
            {price.discount ? (
              <span className="text-progress-completed text-xs/4 font-semibold whitespace-nowrap">
                {price.discount}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  )
}
