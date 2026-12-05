/**
 * Game output DTOs (§5): feed/search summaries, feed sections, filter options,
 * the library superset, and the full detail.
 *
 * `slug` (canonical, backend-owned) is modeled here as OPTIONAL so current
 * authed endpoints still validate before the backend ships it; the public SEO
 * layer (`GET /game/public/:slug`, `GET /game/sitemaps`) relies on it. See memory
 * `seo-rendering-strategy`. Make `slug` required once the backend guarantees it.
 */
import { z } from 'zod'

import {
  gameAchievementSourceSchema,
  gameAgeRatingSchema,
  gameCategorySchema,
  gameGenreSchema,
  gameLanguageCategorySchema,
  gameLanguageTypeSchema,
  gameLibraryProgressStateSchema,
  gameSectionSchema,
  gameStatusSchema,
  gameThemeSchema,
  userGameLibraryStatusSchema,
} from '../enums'
import {
  companiesSchema,
  engineSchema,
  gameConsoleMediaSchema,
  gameConsoleSchema,
  gameDlcSchema,
  gameLibraryListSchema,
  gameReleaseDateSchema,
  ratingSchema,
  timeToBeatSchema,
} from './common'
import { gameLibraryPriceSchema } from './prices'

/** Card model used by feed, search and filter lists. */
export const gameSummarySchema = z.object({
  id: z.string(),
  slug: z.string().optional(), // backend-owned; used to link to /games/[slug]
  name: z.string(),
  rating: ratingSchema.optional(),
  cover: z.string().optional(),
  category: gameCategorySchema,
  status: gameStatusSchema,
  themes: z.array(gameThemeSchema),
  genres: z.array(gameGenreSchema),
  platforms: z.array(gameConsoleSchema),
  releaseDate: z.string().optional(), // ISO date
})
export type GameSummary = z.infer<typeof gameSummarySchema>

/** Compact entry from `GET /game/sitemaps` — drives static params + the sitemap. */
export const gameSitemapEntrySchema = z.object({
  id: z.string(),
  slug: z.string(),
  updatedAt: z.string(), // ISO date → sitemap <lastmod>
})
export type GameSitemapEntry = z.infer<typeof gameSitemapEntrySchema>

/** One horizontal carousel of the home feed; paginates independently (§7). */
export const gameFeedSectionSchema = z.object({
  title: z.string(),
  section: gameSectionSchema,
  nextCursor: z.string().optional(),
  games: z.array(gameSummarySchema),
})
export type GameFeedSection = z.infer<typeof gameFeedSectionSchema>

const keyNameSchema = z.object({ key: z.string(), name: z.string() })

export const gameFilterOptionsSchema = z.object({
  genres: z.array(keyNameSchema),
  themes: z.array(keyNameSchema),
  consoles: z.array(
    z.object({
      id: z.string(),
      media: gameConsoleMediaSchema,
      name: z.string(),
    }),
  ),
})
export type GameFilterOptions = z.infer<typeof gameFilterOptionsSchema>

/** Library item: a GameSummary enriched with the user's progress and extra meta. */
export const gameLibrarySchema = gameSummarySchema.extend({
  progress: z.object({
    status: userGameLibraryStatusSchema,
    state: gameLibraryProgressStateSchema,
    duration: z.number().optional(),
  }),
  lists: z.array(
    gameLibraryListSchema.pick({
      id: true,
      icon: true,
      hexColor: true,
    }),
  ),
  timeToBeat: timeToBeatSchema.optional(),
  engines: z.array(engineSchema),
  companies: companiesSchema,
  // Marks that exist in the current catalogue; drives the remove confirmations.
  achievedAchievementsCount: z.number().int().min(0).optional().default(0),
  // Lowest current price the member sees: Wishlist listing only, `null` elsewhere.
  price: gameLibraryPriceSchema.nullable().optional().default(null),
})
export type GameLibrary = z.infer<typeof gameLibrarySchema>

/**
 * `GET /game/user/library/summary` — games per shelf, grouped with the same rules as
 * the `progressGroup` / `releaseGroup` filters. `total` is the sum of its groups.
 */
export const librarySummarySchema = z.object({
  saved: z.object({
    total: z.number().int().min(0),
    playing: z.number().int().min(0),
    notStarted: z.number().int().min(0),
    completed: z.number().int().min(0),
  }),
  wishlist: z.object({
    total: z.number().int().min(0),
    upcoming: z.number().int().min(0),
    released: z.number().int().min(0),
  }),
})
export type LibrarySummary = z.infer<typeof librarySummarySchema>

const gameMediaSchema = z.object({
  artworks: z.array(z.string()),
  cover: z.string().optional(),
  screenshots: z.array(z.string()),
  videos: z.array(z.string()),
})

const gameLanguageSchema = z.object({
  type: gameLanguageTypeSchema,
  categories: z.array(gameLanguageCategorySchema),
})

/** Ignore future provider enum values without rejecting the rest of the game. */
export const gameLanguagesSchema = z
  .array(z.object({ type: z.string(), categories: z.array(z.string()) }))
  .transform((languages) =>
    languages.flatMap((language) => {
      const type = gameLanguageTypeSchema.safeParse(language.type)
      if (!type.success) return []
      const categories = gameLanguageCategorySchema.options.filter((category) =>
        language.categories.includes(category),
      )
      return categories.length ? [{ type: type.data, categories }] : []
    }),
  )
  .pipe(z.array(gameLanguageSchema))

/** Current user's library state for a game (`GET /game/public/:slug/library`). */
export const gameLibraryStateSchema = z.object({
  saved: z.boolean(),
  lists: z.array(gameLibraryListSchema),
  gameListIds: z.array(z.string()),
  // Achievement ids the user marked in this game (Steam order, current catalogue only).
  achievedAchievementIds: z.array(z.string()).optional().default([]),
})
export type GameLibraryState = z.infer<typeof gameLibraryStateSchema>

/** One Steam achievement. `id` is Steam's API name — content, as far as spoilers go. */
export const gameAchievementSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  hidden: z.boolean(),
  rarity: z.number().nullable(), // % of Steam players (0–100)
  iconUrl: z.string().nullable(),
  iconGrayUrl: z.string().nullable(),
})
export type GameAchievement = z.infer<typeof gameAchievementSchema>

/** Whole catalogue in Steam order; `null` when the game has none (or it failed). */
export const gameAchievementsSchema = z.object({
  source: gameAchievementSourceSchema,
  total: z.number().int().min(1),
  items: z.array(gameAchievementSchema).min(1),
})
export type GameAchievements = z.infer<typeof gameAchievementsSchema>

/** Full game detail — powers both the in-app detail and the public SEO page. */
export const gameDtoSchema = z.object({
  id: z.string(),
  slug: z.string().optional(), // backend-owned; canonical URL key
  name: z.string(),
  description: z.string().optional(),
  storyline: z.string().optional(),
  ageRating: z.array(z.object({ organization: gameAgeRatingSchema, rate: z.string() })),
  rating: ratingSchema.optional(),
  timeToBeat: timeToBeatSchema.optional(),
  media: gameMediaSchema.optional(),
  category: gameCategorySchema,
  status: gameStatusSchema,
  dlcs: z.array(gameDlcSchema),
  expansions: z.array(gameDlcSchema),
  engines: z.array(engineSchema),
  themes: z.array(gameThemeSchema),
  genres: z.array(gameGenreSchema),
  companies: companiesSchema,
  languages: gameLanguagesSchema.optional().default([]),
  platforms: z.array(gameConsoleSchema),
  releaseDates: z.array(gameReleaseDateSchema),
  // Precomputed related games (4–10, or empty). Optional + `[]` default so a backend
  // that doesn't send it yet still validates (the detail just omits the block).
  related: z.array(gameSummarySchema).optional().default([]),
  // Missing or unparseable achievements never break the detail: no block instead.
  achievements: gameAchievementsSchema.nullable().optional().default(null).catch(null),
})
export type GameDto = z.infer<typeof gameDtoSchema>
