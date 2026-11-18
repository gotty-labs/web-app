/**
 * Public surface of the paid-plan («Gotty Plus») feature. The RevenueCat SDK stays
 * behind `services/revenuecat-client` and is loaded lazily on `/plus` only.
 */
export { SubscriptionProvider } from './contexts/subscription-provider'
export { SubscriptionAdvertisingProvider } from './components/subscription-advertising-provider'
export { PlusView } from './components/plus-view'
export { PlusEntryLink } from './components/plus-entry-link'
export { SettingsPlusCard } from './components/settings-plus-card'
export { usePlusEntry } from './hooks/use-plus-entry'
export { useSubscriptionState, type SubscriptionState } from './hooks/use-subscription-state'
export { usePublicAdsDisabled } from './hooks/use-public-ads-disabled'
export { subscriptionStore } from './stores/subscription-store'
