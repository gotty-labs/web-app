/**
 * On-the-wire enums — mirror the backend contract (§6) exactly.
 *
 * Each enum is defined once as a Zod schema (single source of truth) and the
 * matching TypeScript union type is inferred from it. This keeps runtime
 * validation and compile-time types from ever drifting apart.
 *
 * Value access (when you need the literal, not just the type) is available via
 * the schema's `.enum` map, e.g. `gameSectionSchema.enum.TRENDING`.
 */
import { z } from 'zod'

export const platformSchema = z.enum(['IOS', 'ANDROID', 'WEB'])
export type Platform = z.infer<typeof platformSchema>

export const gtLanguageSchema = z.enum(['en', 'es'])
export type GtLanguage = z.infer<typeof gtLanguageSchema>

/** Raw values accepted by `POST /profile/feedback`. */
export const feedbackTypeSchema = z.enum(['idea', 'improvement', 'problem', 'other'])
export type FeedbackType = z.infer<typeof feedbackTypeSchema>

export const appVersionStatusSchema = z.enum([
  'UP_TO_DATE',
  'NEW_VERSION_AVAILABLE',
  'UPDATE_REQUIRED',
])
export type AppVersionStatus = z.infer<typeof appVersionStatusSchema>

/** Feed order = declaration order (§6). */
export const gameSectionSchema = z.enum([
  'UPCOMING_RELEASES',
  'QUICK_TIME',
  'TRENDING',
  'LAST_VIEWED',
  'FAMILY',
  'RATING',
  'CLASSIC',
  'RECENTLY_ADDED',
  'SEASON',
])
export type GameSection = z.infer<typeof gameSectionSchema>

export const gameCategorySchema = z.enum(['MAIN', 'REMAKE', 'REMASTER'])
export type GameCategory = z.infer<typeof gameCategorySchema>

export const gameStatusSchema = z.enum([
  'RELEASED',
  'ALPHA',
  'BETA',
  'EARLY_ACCESS',
  'CANCELLED',
  'RUMORED',
  'DELISTED',
  'UNKNOWN',
])
export type GameStatus = z.infer<typeof gameStatusSchema>

export const gameGenreSchema = z.enum([
  'POINT_AND_CLICK',
  'FIGHTING',
  'SHOOTER',
  'MUSIC',
  'PLATFORM',
  'PUZZLE',
  'RACING',
  'REAL_TIME_STRATEGY',
  'ROLE_PLAYING',
  'SIMULATOR',
  'SPORT',
  'STRATEGY',
  'TURN_BASED_STRATEGY',
  'TACTICAL',
  'HACK_AND_SLASH',
  'QUIZ_TRIVIA',
  'PINBALL',
  'ADVENTURE',
  'INDIE',
  'ARCADE',
  'VISUAL_NOVEL',
  'CARD_AND_BOARD_GAME',
  'MOBA',
])
export type GameGenre = z.infer<typeof gameGenreSchema>

export const gameThemeSchema = z.enum([
  'ACTION',
  'FANTASY',
  'SCIENCE_FICTION',
  'HORROR',
  'THRILLER',
  'SURVIVAL',
  'HISTORICAL',
  'STEALTH',
  'COMEDY',
  'BUSINESS',
  'DRAMA',
  'NON_FICTION',
  'SANDBOX',
  'EDUCATIONAL',
  'KIDS',
  'OPEN_WORLD',
  'WARFARE',
  'PARTY',
  'FOUR_X',
  'MYSTERY',
  'ROMANCE',
])
export type GameTheme = z.infer<typeof gameThemeSchema>

export const gameAgeRatingSchema = z.enum([
  'ESRB',
  'PEGI',
  'CERO',
  'USK',
  'GRAC',
  'CLASS_IND',
  'ACB',
])
export type GameAgeRating = z.infer<typeof gameAgeRatingSchema>

export const gameLanguageCategorySchema = z.enum(['AUDIO', 'SUBTITLES', 'INTERFACE'])
export type GameLanguageCategory = z.infer<typeof gameLanguageCategorySchema>

export const gameLanguageTypeSchema = z.enum([
  'ARABIC',
  'CHINESE_SIMPLIFIED',
  'CHINESE_TRADITIONAL',
  'CZECH',
  'DANISH',
  'DUTCH',
  'ENGLISH_US',
  'ENGLISH_UK',
  'SPANISH_SPAIN',
  'SPANISH_MEXICO',
  'FRENCH',
  'GERMAN',
  'HUNGARIAN',
  'ITALIAN',
  'JAPANESE',
  'KOREAN',
  'NORWEGIAN',
  'POLISH',
  'PORTUGUESE_BRAZIL',
  'PORTUGUESE_PORTUGAL',
  'RUSSIAN',
  'SWEDISH',
  'TURKISH',
  'THAI',
  'FINNISH',
  'UKRAINIAN',
  'VIETNAMESE',
  'HEBREW',
])
export type GameLanguageType = z.infer<typeof gameLanguageTypeSchema>

export const gameReleaseRegionSchema = z.enum([
  'EUROPE',
  'NORTH_AMERICA',
  'AUSTRALIA',
  'NEW_ZEALAND',
  'JAPAN',
  'CHINA',
  'ASIA',
  'WORLDWIDE',
  'KOREA',
  'BRAZIL',
])
export type GameReleaseRegion = z.infer<typeof gameReleaseRegionSchema>

export const gameReleaseStatusSchema = z.enum([
  'ALPHA',
  'BETA',
  'EARLY_ACCESS',
  'OFFLINE',
  'CANCELLED',
  'FULL_RELEASE',
  'ADVANCED_ACCESS',
  'DIGITAL_COMPATIBILITY_RELEASE',
  'NEXT_GEN_OPTIMIZATION_PATCH_RELEASE',
])
export type GameReleaseStatus = z.infer<typeof gameReleaseStatusSchema>

export const gameLibraryProgressStateSchema = z.enum([
  'NOT_STARTED',
  'IN_PROGRESS',
  'BLOCKED',
  'COMPLETED',
])
export type GameLibraryProgressState = z.infer<typeof gameLibraryProgressStateSchema>

export const userGameLibraryStatusSchema = z.enum(['SAVED', 'WHITELIST'])
export type UserGameLibraryStatus = z.infer<typeof userGameLibraryStatusSchema>

/**
 * `GET /game/user/library?progressGroup=` (Library shelves): `PLAYING` covers
 * `IN_PROGRESS` and `BLOCKED`; the other two match their progress state.
 */
export const libraryProgressGroupSchema = z.enum(['PLAYING', 'NOT_STARTED', 'COMPLETED'])
export type LibraryProgressGroup = z.infer<typeof libraryProgressGroupSchema>

/**
 * `GET /game/user/library?releaseGroup=` (Wishlist shelves): `RELEASED` covers the
 * game statuses `RELEASED` and `EARLY_ACCESS`; `UPCOMING`, every other status.
 */
export const libraryReleaseGroupSchema = z.enum(['UPCOMING', 'RELEASED'])
export type LibraryReleaseGroup = z.infer<typeof libraryReleaseGroupSchema>

/** Origin of a game's achievement catalogue (today only Steam). */
export const gameAchievementSourceSchema = z.enum(['STEAM'])
export type GameAchievementSource = z.infer<typeof gameAchievementSourceSchema>

export const consoleFamilySchema = z.enum(['PLAY', 'XBOX', 'SEGA', 'LINUX', 'NINTENDO'])
export type ConsoleFamily = z.infer<typeof consoleFamilySchema>

export const consoleTypeSchema = z.enum([
  'CONSOLE',
  'ARCADE',
  'PLATFORM',
  'OPERATING_SYSTEM',
  'PORTABLE_CONSOLE',
  'COMPUTER',
])
export type ConsoleType = z.infer<typeof consoleTypeSchema>

/** Subscription period of the paid plan (`subscription.plan`). */
export const subscriptionPlanSchema = z.enum(['monthly', 'annual'])
export type SubscriptionPlan = z.infer<typeof subscriptionPlanSchema>

/**
 * Where the paid plan was bought (`subscription.store`). `promotional` = courtesy grant;
 * `test_store` = RevenueCat Test Store (development only, never returned in production).
 */
export const subscriptionStoreSchema = z.enum([
  'app_store',
  'play_store',
  'stripe',
  'promotional',
  'test_store',
])
export type SubscriptionStore = z.infer<typeof subscriptionStoreSchema>

/** Price stores the web knows (`store` in the prices contract). Unknown ones still render. */
export const priceStoreSchema = z.enum([
  'steam',
  'playstation_store',
  'microsoft_store',
  'nintendo_eshop',
  'eneba',
  'kinguin',
  'instant_gaming',
])
export type PriceStore = z.infer<typeof priceStoreSchema>

/** Prices block group: official stores first, key stores second. */
export const priceStoreGroupSchema = z.enum(['official', 'keys'])
export type PriceStoreGroup = z.infer<typeof priceStoreGroupSchema>

/** Platform a key store's key activates on. */
export const keyPlatformSchema = z.enum(['steam', 'playstation', 'xbox', 'nintendo'])
export type KeyPlatform = z.infer<typeof keyPlatformSchema>

export const priceAlertConditionSchema = z.enum(['any_drop', 'target'])
export type PriceAlertCondition = z.infer<typeof priceAlertConditionSchema>

export const priceAlertStatusSchema = z.enum(['active', 'fulfilled'])
export type PriceAlertStatus = z.infer<typeof priceAlertStatusSchema>

/** `PATCH /profile/notification-settings`: only the price-alert e-mail is configurable. */
export const notificationTypeSchema = z.enum(['PRICE_ALERT'])
export type NotificationType = z.infer<typeof notificationTypeSchema>
export const notificationChannelSchema = z.enum(['EMAIL'])
export type NotificationChannel = z.infer<typeof notificationChannelSchema>
