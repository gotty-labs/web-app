/**
 * Backend paid-plan state (`GET /paywall/subscription`). With `refresh`, the backend
 * checks the provider during the request (`verified: true` only then). A provider
 * outage never errors: it answers the stored state with `verified: false`.
 */
import { authedRequest } from '@/features/auth'
import { subscriptionStatusSchema, type SubscriptionStatus } from '@/lib/domain/models'

export function getSubscriptionStatus(
  { refresh }: { refresh: boolean } = { refresh: false },
): Promise<SubscriptionStatus> {
  return authedRequest({
    method: 'GET',
    path: '/paywall/subscription',
    query: refresh ? { refresh: true } : undefined,
    schema: subscriptionStatusSchema,
  })
}
