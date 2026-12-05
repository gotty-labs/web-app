/**
 * The Library showcase for one view (card «Biblioteca como vitrina»): Library shelves
 * by status, Wishlist shelves, a list's single showcase or a group's «See all». Owns
 * the view's data (`useLibraryShowcase`), the detail sheet and its optimistic actions.
 *
 * Mounted with a `key` per view, so switching mode, list or group starts clean. Discs
 * are recalculated from the «My consoles» selection without reloading any game.
 */
'use client'

import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftIcon, LibraryBigIcon } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { wishlistPriceView } from '@/features/prices'
import { useMyConsoles } from '@/hooks/use-my-consoles'
import type { GameLibraryProgressState } from '@/lib/domain/enums'
import type { CreateLibraryListInput } from '@/lib/domain/inputs'
import type { GameLibrary, GameLibraryList } from '@/lib/domain/models'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { useIsCompact } from '../hooks/use-is-compact'
import {
  shelfKeysOf,
  useLibraryShowcase,
  type LibraryView,
  type ShelfData,
  type ShelfKey,
} from '../hooks/use-library-showcase'
import {
  removeGameFromLibrary,
  storeGameInLibrary,
  syncGameLibraryLists,
  updateLibraryList,
} from '../services/library'
import { trackGameAdded } from '../utils/analytics'
import { formatCount, formatFullDate } from '../utils/format'
import { gameProgressStateLabel } from '../utils/labels'
import {
  boxPendants,
  fillTemplate,
  wishlistShelfOf,
  type BoxPendants,
  type LibraryShelfGroup,
  type ShelfGroup,
} from '../utils/library-showcase'

import { CreateLibraryListSheet } from './create-library-list-sheet'
import { LibraryGameSheet, type RemoveKind } from './library-game-sheet'
import { LibraryShelfBox, LibraryShelfSign } from './library-shelf-box'
import {
  FittedShelf,
  ScrollingShelf,
  ShelfSectionHeader,
  StackedShelves,
  type ShelfItem,
} from './library-shelf'

/** «See all» appears below `lg` once a group has more games than this (card 2.3). */
const COMPACT_SEE_ALL_THRESHOLD = 3
/** Skeleton boxes per shelf while loading. */
const SKELETON_BOXES = 6

const ACCENT: Record<ShelfGroup, string> = {
  playing: 'bg-progress-in-progress',
  'not-started': 'bg-progress-not-started',
  completed: 'bg-progress-completed',
  upcoming: 'bg-warning',
  released: 'bg-progress-completed',
}

export function LibraryShowcase({
  view,
  lists,
  onListsChanged,
  onCreateList,
  onSeeAll,
}: {
  view: LibraryView
  lists: GameLibraryList[]
  onListsChanged: () => void
  onCreateList: (input: CreateLibraryListInput) => Promise<GameLibraryList>
  onSeeAll: (group: LibraryShelfGroup) => void
}) {
  const dict = useDictionary()
  const t = dict.app.library
  const locale = useLocale()
  const compact = useIsCompact()
  const { selectedConsoleIds } = useMyConsoles()
  const showcase = useLibraryShowcase(view)
  const mode = view.kind === 'whitelist' ? 'whitelist' : 'library'
  const listId = view.kind === 'list' ? view.listId : undefined

  const [activeGameId, setActiveGameId] = useState<string | null>(null)
  const [activeSnapshot, setActiveSnapshot] = useState<GameLibrary | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const pendingRef = useRef(new Set<string>())
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set())
  const [visibleCounts, setVisibleCounts] = useState<Partial<Record<ShelfKey, number>>>({})

  const allGames = Object.values(showcase.shelves).flatMap((shelf) => shelf?.items ?? [])
  const activeGame = allGames.find((game) => game.id === activeGameId) ?? activeSnapshot

  function setPending(gameId: string, value: boolean) {
    const next = new Set(pendingRef.current)
    if (value) next.add(gameId)
    else next.delete(gameId)
    pendingRef.current = next
    setPendingIds(next)
  }

  /** One optimistic write per game at a time; `undo` restores it if `request` fails. */
  async function run(
    game: GameLibrary,
    undo: () => void,
    request: () => Promise<void>,
    successMessage: string,
  ): Promise<boolean> {
    setPending(game.id, true)
    try {
      await request()
      toast.success(successMessage)
      showcase.refreshSummary()
      return true
    } catch {
      undo()
      toast.error(t.actionFailed)
      return false
    } finally {
      setPending(game.id, false)
    }
  }

  function guard(game: GameLibrary): boolean {
    return !pendingRef.current.has(game.id)
  }

  function updateProgress(game: GameLibrary, state: GameLibraryProgressState, minutes: number) {
    if (!guard(game)) return
    const undo = showcase.applyProgress(game, state, minutes)
    void run(
      game,
      undo,
      () => storeGameInLibrary(game.id, { state, progressDuration: minutes }),
      t.progressSavedToast,
    )
  }

  function remove(game: GameLibrary, kind: RemoveKind) {
    if (!guard(game)) return
    const undo = showcase.applyRemoval(game.id)
    if (kind === 'list' && listId) {
      void run(
        game,
        undo,
        () => updateLibraryList(listId, { gameIds: [game.id], save: false }),
        t.removedFromListToast,
      ).then((done) => {
        if (done) onListsChanged()
      })
      return
    }
    void run(
      game,
      undo,
      () => removeGameFromLibrary(game.id),
      kind === 'whitelist' ? t.removedWhitelistToast : t.removedToast,
    )
  }

  function moveToLibrary(game: GameLibrary) {
    if (!guard(game)) return
    const undo = showcase.applyRemoval(game.id)
    void run(game, undo, () => storeGameInLibrary(game.id, { status: 'SAVED' }), t.addedToast).then(
      (done) => {
        if (done) trackGameAdded(game, 'library', 'library')
      },
    )
  }

  function membership(nextListIds: readonly string[]): GameLibrary['lists'] {
    return lists
      .filter((list) => nextListIds.includes(list.id))
      .map(({ id, icon, hexColor }) => ({ id, icon, hexColor }))
  }

  function updateLists(game: GameLibrary, nextListIds: string[]) {
    if (!guard(game)) return
    const currentListIds = game.lists.map((list) => list.id)
    const leavesList = !!listId && !nextListIds.includes(listId)
    const undo = leavesList
      ? showcase.applyRemoval(game.id)
      : showcase.applyUpdate({ ...game, lists: membership(nextListIds) })
    void run(
      game,
      undo,
      () => syncGameLibraryLists(game.id, currentListIds, nextListIds),
      t.listsUpdatedToast,
    ).then((done) => {
      if (!done) return
      for (const added of nextListIds.filter((id) => !currentListIds.includes(id))) {
        trackGameAdded(game, 'list', 'library', added)
      }
      onListsChanged()
    })
  }

  function handleCreatedList(list: GameLibraryList) {
    setCreateOpen(false)
    if (!activeGame) return
    // The list was created with this game: reflect the membership and close the sheet.
    trackGameAdded(activeGame, 'list', 'library', list.id)
    showcase.applyUpdate({
      ...activeGame,
      lists: [...activeGame.lists, { id: list.id, icon: list.icon, hexColor: list.hexColor }],
    })
    onListsChanged()
    setSheetOpen(false)
  }

  /**
   * Radix returns focus only to a `Dialog.Trigger`; the boxes open the sheet by state,
   * so focus goes back to the game's box by hand (wherever it is now). A box that left
   * the view (removed, moved off a «See all») keeps Radix's default.
   */
  function returnFocusToBox(event: Event, gameId: string) {
    const box = document.querySelector<HTMLElement>(
      `[data-library-box="${CSS.escape(gameId)}"]`,
    )
    if (!box) return
    event.preventDefault()
    box.focus()
  }

  function openGame(game: GameLibrary) {
    setActiveGameId(game.id)
    setActiveSnapshot(game)
    setSheetOpen(true)
  }

  const reportVisible = useCallback((key: ShelfKey, count: number) => {
    setVisibleCounts((current) => (current[key] === count ? current : { ...current, [key]: count }))
  }, [])

  function boxLabel(game: GameLibrary, pendants: BoxPendants): string {
    if (mode === 'whitelist') {
      const release =
        wishlistShelfOf(game.status) === 'released'
          ? t.released
          : game.releaseDate
            ? fillTemplate(t.detailReleasesOn, { date: formatFullDate(game.releaseDate, locale) })
            : ''
      const price = wishlistPriceView(game.price, locale, dict)
      return [game.name, release, price?.price, price?.discount].filter(Boolean).join(', ')
    }
    const state = gameProgressStateLabel(dict, game.progress.state)
    let consoles = ''
    if (pendants.kind === 'unavailable') consoles = t.boxNotOnMyConsoles
    if (pendants.kind === 'consoles') {
      const names = pendants.discs.map((disc) => disc.name)
      const joined =
        pendants.more > 0
          ? fillTemplate(t.boxAndMore, {
              consoles: names.join(', '),
              count: formatCount(pendants.more, locale),
            })
          : new Intl.ListFormat(locale, { type: 'conjunction' }).format(names)
      consoles = fillTemplate(t.boxAvailableOn, { consoles: joined })
    }
    return [game.name, state, consoles].filter(Boolean).join(', ')
  }

  function shelfItems(key: ShelfKey, games: GameLibrary[]): ShelfItem[] {
    return games.map((game) => {
      const pendants = boxPendants(game, selectedConsoleIds)
      const showProgress =
        mode === 'library' &&
        (key === 'playing' ||
          (key === 'all' &&
            (game.progress.state === 'IN_PROGRESS' || game.progress.state === 'BLOCKED')))
      return {
        game,
        box: (
          <LibraryShelfBox
            game={game}
            mode={mode}
            pendants={pendants}
            label={boxLabel(game, pendants)}
            onOpen={() => openGame(game)}
          />
        ),
        sign: <LibraryShelfSign game={game} mode={mode} showProgress={showProgress} />,
      }
    })
  }

  const keys = shelfKeysOf(view)
  let content: ReactNode

  if (showcase.phase === 'loading') {
    content = <ShowcaseSkeleton view={view} compact={compact} />
  } else if (showcase.phase === 'error') {
    content = (
      // Moki pads 12/16 inside an inset 1px ring; our Alert has a real 1px border,
      // so the padding is 1px less to land on the same 110px card.
      <Alert variant="destructive" className="px-3.75 py-2.75">
        <AlertTitle>{t.loadError}</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>{t.actionFailed}</span>
          {/* Moki «Error con reintento»: neutral outline button, no icon (the alert's
              destructive text color must not reach it). */}
          <Button
            variant="outline"
            className="text-foreground"
            data-testid="button.library.retry"
            onClick={showcase.retry}
          >
            {dict.app.actions.retry}
          </Button>
        </AlertDescription>
      </Alert>
    )
  } else if (view.kind === 'list' || view.kind === 'shelf') {
    const key = keys[0]
    const shelf = showcase.shelves[key] as ShelfData
    content =
      shelf.items.length === 0 && !shelf.hasMore && !shelf.error ? (
        <ShowcaseEmpty kind={view.kind === 'list' ? 'list' : 'library'} />
      ) : (
        <StackedShelves
          items={shelfItems(key, shelf.items)}
          paging={{
            hasMore: shelf.hasMore,
            loading: shelf.loading,
            error: shelf.error,
            loadMore: () => showcase.loadMore(key),
          }}
        />
      )
  } else {
    const visible = keys.filter((key) => {
      const shelf = showcase.shelves[key]
      return !!shelf && (shelf.items.length > 0 || shelf.error)
    })
    content =
      visible.length === 0 ? (
        <ShowcaseEmpty kind={mode} />
      ) : (
        <div className="flex flex-col gap-5 lg:gap-8">
          {visible.map((key) => {
            const group = key as ShelfGroup
            const shelf = showcase.shelves[key] as ShelfData
            const known = shelf.total ?? (shelf.hasMore ? Infinity : shelf.items.length)
            const shown = compact ? COMPACT_SEE_ALL_THRESHOLD : (visibleCounts[key] ?? Infinity)
            const seeAll =
              view.kind === 'library' && known > shown
                ? () => onSeeAll(group as LibraryShelfGroup)
                : undefined
            const paging = {
              hasMore: shelf.hasMore,
              loading: shelf.loading,
              error: shelf.error,
              loadMore: () => showcase.loadMore(key),
            }
            return (
              <section key={key} className="flex flex-col lg:gap-2">
                <ShelfSectionHeader
                  group={group}
                  title={shelfTitle(group, t)}
                  total={shelf.total}
                  accentClass={ACCENT[group]}
                  onSeeAll={seeAll}
                />
                {shelf.items.length === 0 && shelf.error ? (
                  <ShelfRetry onRetry={paging.loadMore} />
                ) : view.kind === 'whitelist' ? (
                  compact ? (
                    <ScrollingShelf items={shelfItems(key, shelf.items)} paging={paging} />
                  ) : (
                    <StackedShelves items={shelfItems(key, shelf.items)} paging={paging} />
                  )
                ) : compact ? (
                  <ScrollingShelf items={shelfItems(key, shelf.items)} />
                ) : (
                  <FittedShelf
                    items={shelfItems(key, shelf.items)}
                    onVisibleCount={(count) => reportVisible(key, count)}
                  />
                )}
              </section>
            )
          })}
        </div>
      )
  }

  return (
    <>
      {view.kind === 'shelf' ? (
        <SeeAllHeader group={view.group} total={showcase.shelves[view.group]?.total} />
      ) : null}
      {content}

      {activeGame ? (
        <LibraryGameSheet
          key={activeGame.id}
          game={activeGame}
          mode={mode}
          selectedListId={listId}
          lists={lists}
          open={sheetOpen && !createOpen}
          pending={pendingIds.has(activeGame.id)}
          onOpenChange={(open) => {
            if (!open) setSheetOpen(false)
          }}
          onCreateList={() => setCreateOpen(true)}
          onRemove={(kind) => remove(activeGame, kind)}
          onMoveToLibrary={() => moveToLibrary(activeGame)}
          onUpdateProgress={(state, minutes) => updateProgress(activeGame, state, minutes)}
          onUpdateLists={(listIds) => updateLists(activeGame, listIds)}
          onCloseAutoFocus={(event) => returnFocusToBox(event, activeGame.id)}
        />
      ) : null}

      <CreateLibraryListSheet
        open={createOpen}
        existingLists={lists}
        onOpenChange={setCreateOpen}
        onCreate={(input) =>
          activeGame ? onCreateList({ ...input, gameIds: [activeGame.id] }) : onCreateList(input)
        }
        onCreated={handleCreatedList}
        showGameSearch={false}
        sourceScreen="library"
      />
    </>
  )
}

function shelfTitle(group: ShelfGroup, t: ReturnType<typeof useDictionary>['app']['library']) {
  switch (group) {
    case 'playing':
      return t.shelfPlaying
    case 'not-started':
      return t.shelfNotStarted
    case 'completed':
      return t.shelfCompleted
    case 'upcoming':
      return t.shelfUpcoming
    case 'released':
      return t.shelfReleased
  }
}

function SeeAllHeader({ group, total }: { group: LibraryShelfGroup; total?: number }) {
  const t = useDictionary().app.library
  const locale = useLocale()

  return (
    <header className="flex flex-col items-start gap-3">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/library">
          <ArrowLeftIcon data-icon="inline-start" />
          {t.title}
        </Link>
      </Button>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className={cn('h-7 w-1 shrink-0 rounded-full', ACCENT[group])} />
          <h1
            data-testid={`label.library.shelf.${group.replace('-', '_')}`}
            className="font-heading text-2xl font-semibold tracking-tight lg:text-3xl"
          >
            {shelfTitle(group, t)}
          </h1>
        </div>
        {total !== undefined ? (
          <p className="text-muted-foreground text-sm">
            {fillTemplate(t.seeAllSubtitle, { count: formatCount(total, locale) })}
          </p>
        ) : null}
      </div>
    </header>
  )
}

function ShelfRetry({ onRetry }: { onRetry: () => void }) {
  const dict = useDictionary()
  return (
    <Alert variant="destructive" className="mt-2 px-3.75 py-2.75">
      <AlertTitle>{dict.app.library.loadError}</AlertTitle>
      <AlertDescription>
        <Button
          variant="outline"
          className="text-foreground"
          data-testid="button.library.retry"
          onClick={onRetry}
        >
          {dict.app.actions.retry}
        </Button>
      </AlertDescription>
    </Alert>
  )
}

function ShowcaseEmpty({ kind }: { kind: 'library' | 'whitelist' | 'list' }) {
  const t = useDictionary().app.library
  const title = kind === 'list' ? t.listEmpty : kind === 'whitelist' ? t.whitelistEmpty : t.savedEmpty
  const description =
    kind === 'list'
      ? undefined
      : kind === 'whitelist'
        ? t.whitelistEmptyDescription
        : t.savedEmptyDescription

  return (
    <Empty className="min-h-96 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LibraryBigIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
      {kind === 'list' ? null : (
        <EmptyContent>
          <Button asChild>
            <Link href="/home" data-testid="button.library.explore">
              {t.emptyCta}
            </Link>
          </Button>
        </EmptyContent>
      )}
    </Empty>
  )
}

/** Loading: real header above, shelves with skeleton boxes and signs (card 2.11). */
function ShowcaseSkeleton({ view, compact }: { view: LibraryView; compact: boolean }) {
  const keys = shelfKeysOf(view)
  if (view.kind === 'list' || view.kind === 'shelf') {
    return <StackedShelves items={[]} skeletonRows={2} />
  }
  return (
    <div className="flex flex-col gap-5 lg:gap-8">
      {keys.map((key) => (
        <section key={key} className="flex flex-col lg:gap-2">
          {/* Moki «Cargando»: one 140×20 title bar, no status stripe. */}
          <div className="flex min-h-9 items-center">
            <Skeleton className="h-5 w-35 rounded-sm" />
          </div>
          {compact ? (
            <ScrollingShelf items={[]} skeletons={SKELETON_BOXES} />
          ) : (
            <FittedShelf items={[]} skeletons={SKELETON_BOXES} />
          )}
        </section>
      ))}
    </div>
  )
}
