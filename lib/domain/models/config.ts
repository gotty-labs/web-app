/**
 * App config output DTO (§4.4). `GET /config/startup` should be the first
 * business call after obtaining a session: it drives the force-update gate and
 * the verify-email nudge.
 *
 * On WEB (`gt-origin: WEB`) `version` is omitted (no store / force-update
 * concept) — only `needVerifiedEmail` applies. Modeled as optional accordingly.
 */
import { z } from 'zod'

import { appVersionStatusSchema, platformSchema } from '../enums'

import { subscriptionSchema } from './subscription'

export const startupSchema = z.object({
  version: z
    .object({
      status: appVersionStatusSchema,
      platform: platformSchema,
      min: z.string().optional(),
      latest: z.string().optional(),
      mockup: z.string().optional(),
      storeLink: z.string().optional(),
    })
    .optional(),
  needVerifiedEmail: z.boolean(),
  // Absent when the backend could not resolve the paid plan: clients treat that as a
  // failed lookup and fall back to the last known state.
  subscription: subscriptionSchema.optional(),
})
export type Startup = z.infer<typeof startupSchema>
