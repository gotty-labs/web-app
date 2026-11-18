/**
 * Paid-plan analytics (names and properties identical on iOS, Android and web). Sent
 * through the shared tracker, so they respect the analytics consent. No event carries
 * an email, amounts or payment data.
 */
import { track } from '@/lib/analytics'
import type { PaywallSource } from '@/lib/config/paywall'
import type { SubscriptionPlan } from '@/lib/domain/enums'

import type { PurchaseFailureReason } from '../services/revenuecat-client'

interface PurchasedProduct {
  productId: string
  plan: SubscriptionPlan
}

const productProperties = ({ productId, plan }: PurchasedProduct) => ({
  product_id: productId,
  period: plan,
})

/** Once per paywall presentation to a free member. */
export function trackPaywallViewed(source: PaywallSource): void {
  track({ name: 'paywall_viewed', properties: { source } })
}

export function trackPurchaseStarted(product: PurchasedProduct): void {
  track({ name: 'purchase_started', properties: productProperties(product) })
}

export function trackPurchaseCompleted(product: PurchasedProduct): void {
  track({ name: 'purchase_completed', properties: productProperties(product) })
}

export function trackPurchaseFailed(
  product: PurchasedProduct,
  reason: PurchaseFailureReason,
): void {
  track({ name: 'purchase_failed', properties: { ...productProperties(product), reason } })
}
