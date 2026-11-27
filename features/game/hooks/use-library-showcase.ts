/**
 * Data controller of one Library showcase view (card «Biblioteca como vitrina», 4.3):
 *
 *  - Library shelves: `summary`, then one first page per group with games, in parallel
 *    (`status=SAVED&progressGroup=…`). A failed summary fetches every group and shows
 *    no counts; a shelf «has more» then from its `nextCursor`.
 *  - Wishlist shelves: the same with `status=WHITELIST&releaseGroup=…`; each shelf
 *    pages further at the end of its row.
 *  - List: `listId`, paged. «See all»: one Library group, paged (+ summary for the count).
 *
 * Writes are optimistic: `apply*` change the shelves at once and return an `undo` that
 * puts the game back exactly where it was (shelf, position and counts) if the request
 * fails. After a successful write the summary is read again (`refreshSummary`).
 *
 * The owner mounts one controller per view (keyed), so the initial load runs once; the
 * state only changes inside async callbacks and event handlers.
 */
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { GameLibraryProgressState } from '@/lib/domain/enums'
import type { GetUserLibraryInput } from '@/lib/domain/inputs'
import type { GameLibrary, LibrarySummary } from '@/lib/domain/models'

import { getLibrary, getLibrarySummary } from '../services/library'
import {
  LIBRARY_SHELVES,
  WISHLIST_SHELVES,
  libraryShelfOf,
  progressGroupParam,
  releaseGroupParam,
  type LibraryShelfGroup,
  type ShelfGroup,
  type WishlistShelfGroup,
} from '../utils/library-showcase'

export type LibraryView =
  | { kind: 'library' }
  | { kind: 'whitelist' }
  | { kind: 'list'; listId: string }
  | { kind: 'shelf'; group: LibraryShelfGroup }

/** Shelf key: a group, or `all` for the single showcase of a list. */
export type ShelfKey = ShelfGroup | 'all'

export interface ShelfData {
  items: GameLibrary[]
  /** Games in the group; absent when the summary could not be read. */
  total?: number
  cursor?: string
  hasMore: boolean
  loading: boolean
  error: boolean
}

export type ShowcasePhase = 'loading' | 'ready' | 'error'

interface ShowcaseState {
  phase: ShowcasePhase
  shelves: Partial<Record<ShelfKey, ShelfData>>
}

/** Shelves of a view, in display order. */
export function shelfKeysOf(view: LibraryView): readonly ShelfKey[] {
  if (view.kind === 'library') return LIBRARY_SHELVES
  if (view.kind === 'whitelist') return WISHLIST_SHELVES
  if (view.kind === 'shelf') return [view.group]
  return ['all']
}

function queryOf(view: LibraryView, key: ShelfKey): GetUserLibraryInput {
  if (view.kind === 'list') return { status: 'SAVED', listId: view.listId }
  if (view.kind === 'whitelist') {
    return { status: 'WHITELIST', releaseGroup: releaseGroupParam[key as WishlistShelfGroup] }
  }
  return { status: 'SAVED', progressGroup: progressGroupParam[key as LibraryShelfGroup] }
}

function totalOf(summary: LibrarySummary | null, key: ShelfKey): number | undefined {
  if (!summary) return undefined
  switch (key) {
    case 'playing':
      return summary.saved.playing
    case 'not-started':
      return summary.saved.notStarted
    case 'completed':
      return summary.saved.completed
    case 'upcoming':
      return summary.wishlist.upcoming
    case 'released':
      return summary.wishlist.released
    default:
      return undefined
  }
}

const emptyShelf = (total?: number): ShelfData => ({
  items: [],
  total,
  hasMore: false,
  loading: false,
  error: false,
})

function locate(state: ShowcaseState, gameId: string) {
  for (const [key, shelf] of Object.entries(state.shelves) as [ShelfKey, ShelfData][]) {
    const index = shelf.items.findIndex((game) => game.id === gameId)
    if (index >= 0) return { key, index, game: shelf.items[index] }
  }
  return null
}

function adjust(total: number | undefined, delta: number): number | undefined {
  return total === undefined ? undefined : Math.max(0, total + delta)
}

function withoutGame(state: ShowcaseState, gameId: string): ShowcaseState {
  const found = locate(state, gameId)
  if (!found) return state
  const shelf = state.shelves[found.key] as ShelfData
  return {
    ...state,
    shelves: {
      ...state.shelves,
      [found.key]: {
        ...shelf,
        items: shelf.items.filter((game) => game.id !== gameId),
        total: adjust(shelf.total, -1),
      },
    },
  }
}

function withGame(
  state: ShowcaseState,
  key: ShelfKey,
  game: GameLibrary,
  index: number,
  countKnown: boolean,
): ShowcaseState {
  const shelf = state.shelves[key] ?? emptyShelf(countKnown ? 0 : undefined)
  const items = [...shelf.items]
  items.splice(Math.min(index, items.length), 0, game)
  return {
    ...state,
    shelves: { ...state.shelves, [key]: { ...shelf, items, total: adjust(shelf.total, 1) } },
  }
}

function replaceGame(state: ShowcaseState, game: GameLibrary): ShowcaseState {
  const found = locate(state, game.id)
  if (!found) return state
  const shelf = state.shelves[found.key] as ShelfData
  const items = [...shelf.items]
  items[found.index] = game
  return { ...state, shelves: { ...state.shelves, [found.key]: { ...shelf, items } } }
}

function mergePage(current: GameLibrary[], page: GameLibrary[]): GameLibrary[] {
  const seen = new Set(current.map((game) => game.id))
  return [...current, ...page.filter((game) => !seen.has(game.id))]
}

export interface LibraryShowcase {
  phase: ShowcasePhase
  shelves: Partial<Record<ShelfKey, ShelfData>>
  retry: () => void
  loadMore: (key: ShelfKey) => void
  refreshSummary: () => void
  /** Optimistic progress change; the game moves to the head of its new shelf. */
  applyProgress: (
    game: GameLibrary,
    state: GameLibraryProgressState,
    durationMinutes: number,
  ) => () => void
  /** Optimistic removal from the view (removed, moved to library, out of the list). */
  applyRemoval: (gameId: string) => () => void
  /** Optimistic in-place update (list membership). */
  applyUpdate: (game: GameLibrary) => () => void
}

export function useLibraryShowcase(view: LibraryView): LibraryShowcase {
  const [state, setState] = useState<ShowcaseState>({ phase: 'loading', shelves: {} })
  const [attempt, setAttempt] = useState(0)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  })
  const viewRef = useRef(view)

  useEffect(() => {
    const currentView = viewRef.current
    let active = true
    const keys = shelfKeysOf(currentView)
    const withSummary = currentView.kind !== 'list'

    async function load() {
      const summary = withSummary ? await getLibrarySummary().catch(() => null) : null
      if (!active) return
      // Every shelf of a «See all» or a list is fetched; the shelves views skip the
      // groups the summary reports empty.
      const fetched = keys.filter(
        (key) => currentView.kind !== 'library' && currentView.kind !== 'whitelist'
          ? true
          : totalOf(summary, key) !== 0,
      )
      const results = await Promise.allSettled(
        fetched.map((key) => getLibrary(queryOf(currentView, key))),
      )
      if (!active) return

      const shelves: Partial<Record<ShelfKey, ShelfData>> = {}
      keys.forEach((key) => {
        shelves[key] = emptyShelf(totalOf(summary, key))
      })
      let failures = 0
      results.forEach((result, index) => {
        const key = fetched[index]
        if (result.status === 'fulfilled') {
          shelves[key] = {
            ...emptyShelf(totalOf(summary, key)),
            items: result.value.items,
            cursor: result.value.nextCursor,
            hasMore: !!result.value.nextCursor,
          }
        } else {
          failures += 1
          shelves[key] = { ...emptyShelf(totalOf(summary, key)), error: true }
        }
      })
      const nothingLoaded = fetched.length > 0 && failures === fetched.length
      setState({ phase: nothingLoaded ? 'error' : 'ready', shelves })
    }

    void load()
    return () => {
      active = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ phase: 'loading', shelves: {} })
    setAttempt((current) => current + 1)
  }, [])

  const loadMore = useCallback((key: ShelfKey) => {
    const shelf = stateRef.current.shelves[key]
    if (!shelf || shelf.loading || (!shelf.hasMore && !shelf.error)) return
    const cursor = shelf.cursor
    setState((current) => ({
      ...current,
      shelves: { ...current.shelves, [key]: { ...shelf, loading: true, error: false } },
    }))
    getLibrary({ ...queryOf(viewRef.current, key), cursor })
      .then((page) => {
        setState((current) => {
          const latest = current.shelves[key]
          if (!latest) return current
          return {
            ...current,
            shelves: {
              ...current.shelves,
              [key]: {
                ...latest,
                items: mergePage(latest.items, page.items),
                cursor: page.nextCursor,
                hasMore: !!page.nextCursor,
                loading: false,
              },
            },
          }
        })
      })
      .catch(() => {
        setState((current) => {
          const latest = current.shelves[key]
          if (!latest) return current
          return {
            ...current,
            shelves: { ...current.shelves, [key]: { ...latest, loading: false, error: true } },
          }
        })
      })
  }, [])

  const refreshSummary = useCallback(() => {
    if (viewRef.current.kind === 'list') return
    getLibrarySummary()
      .then((summary) => {
        setState((current) => {
          const shelves = { ...current.shelves }
          for (const key of Object.keys(shelves) as ShelfKey[]) {
            const shelf = shelves[key] as ShelfData
            shelves[key] = { ...shelf, total: totalOf(summary, key) }
          }
          return { ...current, shelves }
        })
      })
      .catch(() => {
        // Keep the optimistic counts.
      })
  }, [])

  const restore = useCallback(
    (original: GameLibrary, origin: { key: ShelfKey; index: number }) => () => {
      setState((current) => {
        const countKnown = current.shelves[origin.key]?.total !== undefined
        return withGame(withoutGame(current, original.id), origin.key, original, origin.index, countKnown)
      })
    },
    [],
  )

  const applyProgress = useCallback(
    (game: GameLibrary, progressState: GameLibraryProgressState, durationMinutes: number) => {
      const found = locate(stateRef.current, game.id)
      const original = found?.game ?? game
      const updated: GameLibrary = {
        ...original,
        progress: { ...original.progress, state: progressState, duration: durationMinutes },
      }
      const currentView = viewRef.current
      const targetKey: ShelfKey | null =
        currentView.kind === 'list'
          ? 'all'
          : currentView.kind === 'shelf'
            ? libraryShelfOf(progressState) === currentView.group
              ? currentView.group
              : null
            : libraryShelfOf(progressState)

      setState((current) => {
        const at = locate(current, game.id)
        if (!at) return current
        if (targetKey === at.key) return replaceGame(current, updated)
        const without = withoutGame(current, game.id)
        if (!targetKey) return without
        const countKnown = current.shelves[at.key]?.total !== undefined
        return withGame(without, targetKey, updated, 0, countKnown)
      })
      return found ? restore(original, found) : () => {}
    },
    [restore],
  )

  const applyRemoval = useCallback(
    (gameId: string) => {
      const found = locate(stateRef.current, gameId)
      setState((current) => withoutGame(current, gameId))
      return found ? restore(found.game, found) : () => {}
    },
    [restore],
  )

  const applyUpdate = useCallback((game: GameLibrary) => {
    const found = locate(stateRef.current, game.id)
    setState((current) => replaceGame(current, game))
    return found
      ? () => setState((current) => replaceGame(current, found.game))
      : () => {}
  }, [])

  return {
    phase: state.phase,
    shelves: state.shelves,
    retry,
    loadMore,
    refreshSummary,
    applyProgress,
    applyRemoval,
    applyUpdate,
  }
}
