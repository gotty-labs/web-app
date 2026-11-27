/**
 * Profile clients (§4.2, Member-access). All go through `authedRequest`.
 *
 * `push-token` is intentionally omitted: blocked on WEB (50080) — no web push in
 * this iteration. (Profile routes are not guest-friendly → guests get 50047, but
 * web is always authenticated so that doesn't arise.)
 */
import { authedRequest } from '@/features/auth'
import { voidDataSchema } from '@/lib/api/envelope'
import {
  feedbackInputSchema,
  ownedConsolesInputSchema,
  verifyEmailInputSchema,
  type FeedbackInput,
  type OwnedConsolesInput,
  type VerifyEmailInput,
} from '@/lib/domain/inputs'
import {
  ownedConsolesSchema,
  startVerifyEmailSchema,
  type OwnedConsoles,
  type StartVerifyEmail,
} from '@/lib/domain/models'

/** Send product feedback, omitting the optional email unless a reply is requested. */
export async function sendFeedback(input: FeedbackInput): Promise<void> {
  const email = input.email?.trim()
  const body = feedbackInputSchema.parse({
    type: input.type,
    message: input.message,
    wantsReply: input.wantsReply,
    ...(input.wantsReply && email ? { email } : {}),
  })

  await authedRequest({
    method: 'POST',
    path: '/profile/feedback',
    body,
    schema: voidDataSchema,
  })
}

/** Begin email verification; backend sends an OTP and returns the recipient. */
export function startVerifyEmail(): Promise<StartVerifyEmail> {
  return authedRequest({
    method: 'GET',
    path: '/profile/start-verify-email',
    schema: startVerifyEmailSchema,
  })
}

/** Confirm the 6-digit OTP. */
export async function verifyEmail(input: VerifyEmailInput): Promise<void> {
  await authedRequest({
    method: 'PATCH',
    path: '/profile/verify-email',
    body: verifyEmailInputSchema.parse(input),
    schema: voidDataSchema,
  })
}

/** Trigger the change-password flow (backend sends a reset email). */
export async function changePassword(): Promise<void> {
  await authedRequest({
    method: 'POST',
    path: '/profile/change-password',
    schema: voidDataSchema,
  })
}

/** Read the «My consoles» selection; an empty list means every console applies. */
export function getOwnedConsoles(): Promise<OwnedConsoles> {
  return authedRequest({
    method: 'GET',
    path: '/profile/owned-consoles',
    schema: ownedConsolesSchema,
  })
}

/**
 * Replace the «My consoles» selection. Send `[]` for «every console» (the backend also
 * clears a selection that covers the whole catalogue).
 */
export async function setOwnedConsoles(input: OwnedConsolesInput): Promise<void> {
  await authedRequest({
    method: 'PATCH',
    path: '/profile/owned-consoles',
    body: ownedConsolesInputSchema.parse(input),
    schema: voidDataSchema,
  })
}
