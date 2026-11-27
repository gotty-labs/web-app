/**
 * Profile output DTOs (§4.2). Most profile mutations return `void` (the client
 * substitutes `{ success: true }`); only start-verify-email returns a payload.
 */
import { z } from 'zod'

/** `GET /profile/start-verify-email` → where the OTP was sent. */
export const startVerifyEmailSchema = z.object({
  recipient: z.string(),
})
export type StartVerifyEmail = z.infer<typeof startVerifyEmailSchema>

/**
 * `GET /profile/owned-consoles` → the «My consoles» selection (catalogue consoles only).
 * Empty means no saved selection: every console applies.
 */
export const ownedConsolesSchema = z.object({
  consoleIds: z.array(z.string()),
})
export type OwnedConsoles = z.infer<typeof ownedConsolesSchema>
