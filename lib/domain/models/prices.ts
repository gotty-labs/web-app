/**
 * Game prices output DTOs (card «Precios de juegos: histórico y alertas», §4.1).
 *
 * Amounts are integer euro cents; day dates are `YYYY-MM-DD` (Europe/Madrid days) and
 * instants ISO-8601 UTC, both kept as strings (formatting is a presentation concern).
 * `store` and `keyPlatform` stay open strings: a store the web does not know yet must
 * still render with the name the backend sends and a generic icon (§3.1).
 */
import { z } from 'zod'

import { priceAlertConditionSchema, priceAlertStatusSchema, priceStoreGroupSchema } from '../enums'

const storeRefSchema = z.object({
  store: z.string(),
  storeName: z.string(),
})

/** One row of the block: an official store, or a key store + key platform. */
export const gamePriceOfferSchema = storeRefSchema.extend({
  offerId: z.string(),
  keyPlatform: z.string().nullable(),
  priceCents: z.number().int().min(0),
  regularPriceCents: z.number().int().nullable(),
  discountPercent: z.number().int().nullable(),
  discountEndsAt: z.string().nullable(),
  priceDate: z.string(),
  url: z.string(),
})
export type GamePriceOffer = z.infer<typeof gamePriceOfferSchema>

/** A store with no price, only a search link (Instant Gaming). */
export const gamePriceSearchLinkSchema = storeRefSchema.extend({ url: z.string() })
export type GamePriceSearchLink = z.infer<typeof gamePriceSearchLinkSchema>

export const gamePriceGroupSchema = z.object({
  group: priceStoreGroupSchema,
  offers: z.array(gamePriceOfferSchema),
  searchLinks: z.array(gamePriceSearchLinkSchema),
})
export type GamePriceGroup = z.infer<typeof gamePriceGroupSchema>

export const gamePriceLowestRecordedSchema = storeRefSchema.extend({
  priceCents: z.number().int().min(0),
  keyPlatform: z.string().nullable(),
  date: z.string(),
})
export type GamePriceLowestRecorded = z.infer<typeof gamePriceLowestRecordedSchema>

/** A watched offer; `priceCents` is null while it has no current price. */
export const priceAlertOfferSchema = storeRefSchema.extend({
  offerId: z.string(),
  keyPlatform: z.string().nullable(),
  priceCents: z.number().int().min(0).nullable(),
})
export type PriceAlertOffer = z.infer<typeof priceAlertOfferSchema>

export const priceAlertSchema = z.object({
  gameId: z.string(),
  slug: z.string(),
  name: z.string(),
  cover: z.string().nullable(),
  offers: z.array(priceAlertOfferSchema),
  condition: priceAlertConditionSchema,
  targetPriceCents: z.number().int().nullable(),
  status: priceAlertStatusSchema,
  currentLowest: storeRefSchema
    .extend({ priceCents: z.number().int().min(0), keyPlatform: z.string().nullable() })
    .nullable(),
  updatedAt: z.string(),
})
export type PriceAlert = z.infer<typeof priceAlertSchema>

/** `PUT /game/:slug/price-alert` → the alert plus whether the game had none before. */
export const priceAlertUpsertSchema = priceAlertSchema.extend({ created: z.boolean() })
export type PriceAlertUpsert = z.infer<typeof priceAlertUpsertSchema>

/** The block's data for the user of the request; never empty when present. */
export const gamePricesSchema = z.object({
  country: z.string(),
  currency: z.string(),
  lastUpdatedOn: z.string(),
  groups: z.array(gamePriceGroupSchema),
  lowestRecorded: gamePriceLowestRecordedSchema.nullable(),
  historyFirstDate: z.string().nullable(),
  alert: priceAlertSchema.nullable(),
})
export type GamePrices = z.infer<typeof gamePricesSchema>

/** `GET /game/public/:slug/prices` — `null` means no block. */
export const gamePublicPricesSchema = z.object({ prices: gamePricesSchema.nullable() })
export type GamePublicPrices = z.infer<typeof gamePublicPricesSchema>

export const gamePricePointSchema = z.object({
  date: z.string(),
  priceCents: z.number().int().min(0),
})
export type GamePricePoint = z.infer<typeof gamePricePointSchema>

/** One line of the chart: the first record and each day the price changed. */
export const gamePriceSeriesSchema = storeRefSchema.extend({
  offerId: z.string(),
  keyPlatform: z.string().nullable(),
  lastDate: z.string(),
  points: z.array(gamePricePointSchema),
})
export type GamePriceSeries = z.infer<typeof gamePriceSeriesSchema>

/** `GET /game/:slug/prices/history` (Plus) — the full history; ranges apply client-side. */
export const gamePriceHistorySchema = z.object({
  gameId: z.string(),
  country: z.string(),
  currency: z.string(),
  firstDate: z.string().nullable(),
  series: z.array(gamePriceSeriesSchema),
})
export type GamePriceHistory = z.infer<typeof gamePriceHistorySchema>

/** `GET /profile/price-alerts` (Plus) — one page plus the e-mail and push state. */
export const priceAlertsPageSchema = z.object({
  emailEnabled: z.boolean(),
  pushAvailable: z.boolean(),
  items: z.array(priceAlertSchema),
  nextCursor: z.string().optional(),
})
export type PriceAlertsPage = z.infer<typeof priceAlertsPageSchema>

/** `price` of a Wishlist game in `GET /game/user/library` (null elsewhere). */
export const gameLibraryPriceSchema = z.object({
  priceCents: z.number().int().min(0),
  discountPercent: z.number().int().nullable(),
  store: z.string(),
  currency: z.string(),
})
export type GameLibraryPrice = z.infer<typeof gameLibraryPriceSchema>
