/**
 * Pure rules of the Library showcase (card «Biblioteca como vitrina», §4.1 F), shared
 * by the shelves, the boxes and the detail sheet: which shelf a game sits on, which
 * console discs hang from its box, and its progress figures. Same rules as iOS and
 * Android.
 */
import { Duration } from 'luxon'

import type {
  GameLibraryProgressState,
  GameStatus,
  LibraryProgressGroup,
  LibraryReleaseGroup,
} from '@/lib/domain/enums'
import type { GameConsole, GameLibrary } from '@/lib/domain/models'

/** Every shelf of the showcase: three Library groups and two Wishlist groups. */
export type ShelfGroup = 'playing' | 'not-started' | 'completed' | 'upcoming' | 'released'

export const LIBRARY_SHELVES = ['playing', 'not-started', 'completed'] as const
export const WISHLIST_SHELVES = ['upcoming', 'released'] as const
export type LibraryShelfGroup = (typeof LIBRARY_SHELVES)[number]
export type WishlistShelfGroup = (typeof WISHLIST_SHELVES)[number]

/** Most discs a box shows: the third one becomes «+N» once there are 4 or more. */
const MAX_PENDANT_DISCS = 3

export const progressGroupParam: Record<LibraryShelfGroup, LibraryProgressGroup> = {
  playing: 'PLAYING',
  'not-started': 'NOT_STARTED',
  completed: 'COMPLETED',
}

export const releaseGroupParam: Record<WishlistShelfGroup, LibraryReleaseGroup> = {
  upcoming: 'UPCOMING',
  released: 'RELEASED',
}

/** `?shelf=` values the web accepts for «See all» (Library groups only). */
export function parseShelfParam(value: unknown): LibraryShelfGroup | undefined {
  return LIBRARY_SHELVES.find((group) => group === value)
}

/** Test/accessibility id segment: `not-started` → `not_started`. */
export function shelfTestId(group: ShelfGroup): string {
  return group.replace('-', '_')
}

export function libraryShelfOf(state: GameLibraryProgressState): LibraryShelfGroup {
  if (state === 'NOT_STARTED') return 'not-started'
  if (state === 'COMPLETED') return 'completed'
  return 'playing'
}

/** «Available now» is the game's release status, never its (regional) date. */
export function wishlistShelfOf(status: GameStatus): WishlistShelfGroup {
  return status === 'RELEASED' || status === 'EARLY_ACCESS' ? 'released' : 'upcoming'
}

export type BoxPendants =
  | { kind: 'none' }
  | { kind: 'completed' }
  | { kind: 'unavailable' }
  | { kind: 'consoles'; discs: GameConsole[]; more: number; candidates: GameConsole[] }

/**
 * Discs hanging from a Library box. With a saved selection the candidates are the
 * game's consoles inside it (backend order); without one, all its consoles.
 */
export function boxPendants(
  game: Pick<GameLibrary, 'platforms' | 'progress'>,
  selectedConsoleIds: readonly string[],
): BoxPendants {
  if (game.progress.state === 'COMPLETED') return { kind: 'completed' }
  if (game.platforms.length === 0) return { kind: 'none' }

  const selection = new Set(selectedConsoleIds)
  const candidates =
    selection.size === 0
      ? game.platforms
      : game.platforms.filter((platform) => selection.has(platform.id))
  if (candidates.length === 0) return { kind: 'unavailable' }
  if (candidates.length <= MAX_PENDANT_DISCS) {
    return { kind: 'consoles', discs: candidates, more: 0, candidates }
  }
  const shown = MAX_PENDANT_DISCS - 1
  return {
    kind: 'consoles',
    discs: candidates.slice(0, shown),
    more: candidates.length - shown,
    candidates,
  }
}

export interface ProgressFigures {
  /** `progress.duration` minutes → hours. */
  hoursPlayed: number
  /** `timeToBeat.total` seconds → hours; absent without an estimate. */
  totalHours?: number
  /** Played over total, clamped to 0–100; absent without an estimate. */
  percent?: number
}

export function progressFigures(
  game: Pick<GameLibrary, 'progress' | 'timeToBeat'>,
): ProgressFigures {
  const hoursPlayed = Math.max(0, game.progress.duration ?? 0) / 60
  const totalSeconds = game.timeToBeat?.total
  if (!totalSeconds || totalSeconds <= 0) return { hoursPlayed }
  const totalHours = Duration.fromObject({ seconds: totalSeconds }).as('hours')
  const percent =
    game.progress.state === 'COMPLETED'
      ? 100
      : Math.min(100, Math.max(0, (hoursPlayed / totalHours) * 100))
  return { hoursPlayed, totalHours, percent }
}

/** `timeToBeat.average` seconds → hours; absent without data. */
export function averageLengthHours(game: Pick<GameLibrary, 'timeToBeat'>): number | undefined {
  const seconds = game.timeToBeat?.average
  return seconds && seconds > 0 ? Duration.fromObject({ seconds }).as('hours') : undefined
}

/** Replaces `{name}` placeholders of a dictionary template. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (copy, [key, value]) => copy.replaceAll(`{${key}}`, value),
    template,
  )
}
