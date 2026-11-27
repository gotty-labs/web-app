/**
 * What hangs from the top edge of a showcase box (Moki `ShelfPendant/…`), each piece on
 * a thread of its own length:
 *  - Library, not completed: console discs (up to 2 + «+N», or 3), or the grey
 *    «not on your consoles» disc; nothing for a game without consoles.
 *  - Library, completed: a green rosette with a check.
 *  - Wishlist: one tag — day and month when it is upcoming with a date, «OUT · now» when
 *    it is available; nothing for an upcoming game without a date.
 * Decorative: the box's accessible name already says the same (`aria-hidden`).
 */
'use client'

import { CheckIcon } from 'lucide-react'

import { AppImage } from '@/components/app-image'
import { GamepadOffIcon } from '@/components/icons/gamepad-off-icon'
import type { GameLibrary } from '@/lib/domain/models'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { formatDayMonthParts } from '../utils/format'
import { wishlistShelfOf, type BoxPendants } from '../utils/library-showcase'

/** Thread lengths cycle so neighbouring pendants never hang at the same height. */
const THREAD_CLASSES = [
  'h-shelf-thread-1-compact lg:h-shelf-thread-1',
  'h-shelf-thread-2-compact lg:h-shelf-thread-2',
  'h-shelf-thread-3-compact lg:h-shelf-thread-3',
] as const

function Thread({ index }: { index: number }) {
  return <span className={cn('shelf-thread w-px shrink-0', THREAD_CLASSES[index % 3])} />
}

const discClass =
  'border-card shadow-shelf-pendant flex size-shelf-disc shrink-0 items-center justify-center overflow-clip rounded-full border-2'

export function LibraryShelfPendants({
  game,
  mode,
  pendants,
}: {
  game: GameLibrary
  mode: 'library' | 'whitelist'
  pendants: BoxPendants
}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 right-1.5 z-10 flex items-start -space-x-1 lg:right-2 lg:space-x-0.5"
    >
      {mode === 'whitelist' ? <ReleaseTag game={game} /> : <LibraryPendants pendants={pendants} />}
    </div>
  )
}

function LibraryPendants({ pendants }: { pendants: BoxPendants }) {
  if (pendants.kind === 'none') return null

  if (pendants.kind === 'completed') {
    return (
      <span className="flex w-shelf-rosette flex-col items-center">
        <Thread index={2} />
        <span className="relative h-shelf-rosette-height w-shelf-rosette">
          <span className="bg-progress-completed/70 absolute top-5 left-1.25 h-shelf-ribbon-height w-shelf-ribbon rotate-12 [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]" />
          <span className="bg-progress-completed/70 absolute top-5 left-4 h-shelf-ribbon-height w-shelf-ribbon -rotate-12 [clip-path:polygon(0_0,100%_0,100%_100%,50%_72%,0_100%)]" />
          <span className="bg-progress-completed text-progress-completed-foreground shadow-shelf-pendant ring-progress-completed-foreground/35 absolute inset-x-0 top-0 flex size-shelf-rosette items-center justify-center rounded-full ring-2 ring-inset">
            <CheckIcon className="size-4" strokeWidth={3} />
          </span>
        </span>
      </span>
    )
  }

  if (pendants.kind === 'unavailable') {
    return (
      <span className="flex w-shelf-disc flex-col items-center">
        <Thread index={0} />
        <span className={cn(discClass, 'bg-progress-not-started text-foreground')}>
          <GamepadOffIcon className="size-4" />
        </span>
      </span>
    )
  }

  return (
    <>
      {pendants.discs.map((platform, index) => (
        <span key={platform.id} className="flex w-shelf-disc flex-col items-center">
          <Thread index={index} />
          <span className={discClass} style={{ backgroundColor: platform.media.color }}>
            {platform.media.image ? (
              <AppImage
                src={platform.media.image}
                alt=""
                width={28}
                height={28}
                sizes="1.75rem"
                wrapperClassName="size-full bg-transparent"
                className="size-full object-cover"
              />
            ) : null}
          </span>
        </span>
      ))}
      {pendants.more > 0 ? (
        <span className="flex w-shelf-disc flex-col items-center">
          <Thread index={pendants.discs.length} />
          <span className={cn(discClass, 'bg-secondary text-foreground text-caption-small font-bold')}>
            +{pendants.more}
          </span>
        </span>
      ) : null}
    </>
  )
}

function ReleaseTag({ game }: { game: GameLibrary }) {
  const t = useDictionary().app.library
  const locale = useLocale()
  const released = wishlistShelfOf(game.status) === 'released'
  const parts = !released && game.releaseDate ? formatDayMonthParts(game.releaseDate, locale) : null
  if (!released && !parts) return null

  const title = released ? t.pendantReleasedTitle : parts?.day
  const subtitle = released ? t.pendantReleasedSubtitle : parts?.month

  return (
    <span className="flex flex-col items-center">
      <Thread index={0} />
      <span
        className={cn(
          'shadow-shelf-pendant flex min-w-shelf-tag flex-col items-center gap-px rounded-sm px-1.5 pt-1.5 pb-1.25 font-pixel',
          released ? 'bg-success text-success-foreground' : 'bg-foreground text-background',
        )}
      >
        <span className="bg-background size-1 rounded-full" />
        <span className="text-base/4 font-bold">{title}</span>
        <span className="text-caption-small/3 font-medium">{subtitle}</span>
      </span>
    </span>
  )
}
