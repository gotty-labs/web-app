/**
 * Paid-plan («Gotty Plus») state of the account, as the backend resolves it on every
 * request. Same shape in `GET /config/startup` (`subscription`, optional) and
 * `GET /paywall/subscription` (`{ subscription, verified }`). `expiresAt` stays an ISO
 * string; converting it to a `DateTime` is a presentation concern.
 */
import { z } from 'zod'

import { subscriptionPlanSchema, subscriptionStoreSchema } from '../enums'

export const subscriptionSchema = z.object({
  active: z.boolean(),
  plan: subscriptionPlanSchema.nullable(),
  store: subscriptionStoreSchema.nullable(),
  expiresAt: z.string().nullable(),
  willRenew: z.boolean(),
  billingIssue: z.boolean(),
})
export type Subscription = z.infer<typeof subscriptionSchema>

/** `verified` is true only when the backend checked the provider during this request. */
export const subscriptionStatusSchema = z.object({
  subscription: subscriptionSchema,
  verified: z.boolean(),
})
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>

/** The inactive object the backend sends for a free account or a guest. */
export const INACTIVE_SUBSCRIPTION: Subscription = {
  active: false,
  plan: null,
  store: null,
  expiresAt: null,
  willRenew: false,
  billingIssue: false,
}
