/** Price alert and notification-preference inputs (card «Precios de juegos», §4.1.4–4.1.5). */
import { z } from 'zod'

import {
  notificationChannelSchema,
  notificationTypeSchema,
  priceAlertConditionSchema,
} from '../enums'

/** Target price bounds: 0,01 € to 999,99 € (in cents). */
export const PRICE_ALERT_TARGET_MIN_CENTS = 1
export const PRICE_ALERT_TARGET_MAX_CENTS = 99_999
/** The backend accepts up to 30 watched offers per alert. */
export const PRICE_ALERT_MAX_OFFERS = 30

/** `PUT /game/:slug/price-alert` — creates or replaces the alert of that game. */
export const upsertPriceAlertInputSchema = z
  .object({
    offerIds: z
      .array(z.string().min(1))
      .min(1)
      .max(PRICE_ALERT_MAX_OFFERS)
      .refine((ids) => new Set(ids).size === ids.length),
    condition: priceAlertConditionSchema,
    targetPriceCents: z
      .number()
      .int()
      .min(PRICE_ALERT_TARGET_MIN_CENTS)
      .max(PRICE_ALERT_TARGET_MAX_CENTS)
      .nullable(),
  })
  .refine((input) => (input.condition === 'target') === (input.targetPriceCents !== null))
export type UpsertPriceAlertInput = z.infer<typeof upsertPriceAlertInputSchema>

/** `PATCH /profile/notification-settings` — today only the price-alert e-mail. */
export const notificationSettingInputSchema = z.object({
  type: notificationTypeSchema,
  channel: notificationChannelSchema,
  enabled: z.boolean(),
})
export type NotificationSettingInput = z.infer<typeof notificationSettingInputSchema>
