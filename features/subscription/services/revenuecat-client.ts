/**
 * RevenueCat web SDK wrapper — the only module that touches `@revenuecat/purchases-js`.
 * The web buys «Gotty Plus» end to end through it: offer (products, prices, periods),
 * the Stripe-hosted checkout and the management URL. The Gotty backend never creates
 * checkout or portal sessions.
 *
 * Identity: the SDK is configured with the Gotty ACCOUNT id as app user id — never an
 * anonymous id, never for guests. Switching accounts calls `changeUser`. The account
 * email is passed ONLY when a purchase starts, so Stripe's page doesn't ask for it.
 *
 * The SDK is imported lazily: it only loads on `/plus`, never on other screens.
 *
 * Verified in the SDK source (1.73.0): with a Stripe (`strp_`) or Test Store (`test_`)
 * key, `purchase()` mounts the checkout inside the current page and resolves its promise
 * there — no redirect, so no return URL is needed (spec note in 2.4).
 */
import type { Package, Purchases as PurchasesInstance } from '@revenuecat/purchases-js'

import { env } from '@/lib/config/env'
import type { SubscriptionPlan } from '@/lib/domain/enums'

/** Missing public key (e.g. a local build): the paywall shows its error state. */
export class PaywallUnavailableError extends Error {
  constructor() {
    super('RevenueCat public API key is not configured')
    this.name = 'PaywallUnavailableError'
  }
}

export interface PlanOption {
  plan: SubscriptionPlan
  /** Store product id (analytics `product_id`). */
  productId: string
  amountMicros: number | null
  currency: string | null
  /** SDK-formatted price, used only if the numeric amount is missing. */
  fallbackPrice: string
  /** Opaque SDK package, handed back to `purchase`. */
  rcPackage: Package
}

/** `purchase_failed.reason` categories (never free text). */
export type PurchaseFailureReason =
  | 'network'
  | 'store_unavailable'
  | 'payment_not_allowed'
  | 'product_unavailable'
  | 'activation_timeout'
  | 'unknown'

export type PurchaseOutcome =
  | { status: 'completed' }
  | { status: 'cancelled' }
  /** RevenueCat says the account already owns it: confirm without purchase events. */
  | { status: 'already_owned' }
  | { status: 'failed'; reason: PurchaseFailureReason }

async function loadSdk() {
  return import('@revenuecat/purchases-js')
}

async function purchasesFor(appUserId: string): Promise<PurchasesInstance> {
  const apiKey = env.subscription.revenueCatPublicApiKey
  if (!apiKey) throw new PaywallUnavailableError()
  const { Purchases } = await loadSdk()
  if (Purchases.isConfigured()) {
    const instance = Purchases.getSharedInstance()
    if (instance.getAppUserId() !== appUserId) await instance.changeUser(appUserId)
    return instance
  }
  return Purchases.configure({ apiKey, appUserId })
}

function planOf(pkg: Package): SubscriptionPlan | null {
  const period = pkg.product.period
  if (!period) return null
  // `PeriodUnit` is a runtime enum: compare its string value so the SDK stays lazy.
  const unit: string = period.unit
  if (unit === 'month' && period.number === 1) return 'monthly'
  if ((unit === 'year' && period.number === 1) || (unit === 'month' && period.number === 12)) {
    return 'annual'
  }
  return null
}

const PLAN_ORDER: readonly SubscriptionPlan[] = ['monthly', 'annual']

/**
 * The served monthly/annual packages of the current offering, monthly first. Anything
 * else (weekly, lifetime…) is not represented by the paywall and is skipped.
 */
export async function getPlanOptions(appUserId: string): Promise<PlanOption[]> {
  const purchases = await purchasesFor(appUserId)
  const offerings = await purchases.getOfferings()
  const packages = offerings.current?.availablePackages ?? []

  const byPlan = new Map<SubscriptionPlan, PlanOption>()
  for (const rcPackage of packages) {
    const plan = planOf(rcPackage)
    if (!plan || byPlan.has(plan)) continue
    const price = rcPackage.product.price
    byPlan.set(plan, {
      plan,
      productId: rcPackage.product.identifier,
      amountMicros: Number.isFinite(price.amountMicros) ? price.amountMicros : null,
      currency: /^[A-Z]{3}$/.test(price.currency) ? price.currency : null,
      fallbackPrice: price.formattedPrice,
      rcPackage,
    })
  }
  return PLAN_ORDER.flatMap((plan) => byPlan.get(plan) ?? [])
}

async function failureReason(error: unknown): Promise<PurchaseFailureReason> {
  const { ErrorCode, PurchasesError } = await loadSdk()
  if (!(error instanceof PurchasesError)) return 'unknown'
  switch (error.errorCode) {
    case ErrorCode.NetworkError:
      return 'network'
    case ErrorCode.StoreProblemError:
    case ErrorCode.UnknownBackendError:
    case ErrorCode.UnexpectedBackendResponseError:
    case ErrorCode.ConfigurationError:
    case ErrorCode.InvalidCredentialsError:
      return 'store_unavailable'
    case ErrorCode.PurchaseNotAllowedError:
    case ErrorCode.InvalidEmailError:
    // From `purchase()` the SDK (1.73) only raises it for its checkout's
    // MissingEmailError, i.e. RevenueCat rejected the email (7012 / 7834 / 7879);
    // the backend code itself is dropped when the flow error is converted.
    case ErrorCode.PurchaseInvalidError:
      return 'payment_not_allowed'
    case ErrorCode.ProductNotAvailableForPurchaseError:
    case ErrorCode.IneligibleError:
      return 'product_unavailable'
    default:
      return 'unknown'
  }
}

export async function purchasePlan({
  appUserId,
  option,
  email,
  locale,
}: {
  appUserId: string
  option: PlanOption
  email: string
  locale: string
}): Promise<PurchaseOutcome> {
  try {
    const purchases = await purchasesFor(appUserId)
    await purchases.purchase({
      rcPackage: option.rcPackage,
      customerEmail: email,
      selectedLocale: locale,
      // Gotty shows its own activation + success screens.
      skipSuccessPage: true,
    })
    return { status: 'completed' }
  } catch (error) {
    const { ErrorCode, PurchasesError } = await loadSdk()
    if (error instanceof PurchasesError) {
      if (error.errorCode === ErrorCode.UserCancelledError) return { status: 'cancelled' }
      if (error.errorCode === ErrorCode.ProductAlreadyPurchasedError) {
        return { status: 'already_owned' }
      }
    }
    return { status: 'failed', reason: await failureReason(error) }
  }
}

/** Management URL RevenueCat holds for the account (Stripe customer portal), or null. */
export async function getManagementUrl(appUserId: string): Promise<string | null> {
  const purchases = await purchasesFor(appUserId)
  const info = await purchases.getCustomerInfo()
  return info.managementURL
}
