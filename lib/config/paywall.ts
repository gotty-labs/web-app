/**
 * The «Gotty Plus» route, shared by every entry point (sidebar, settings, ad labels,
 * AdBlock notice, the public game page). Lives in `lib/` because those entry points
 * belong to different features. `/plus` is part of the app zone (session, noindex) and
 * is deliberately NOT one of the native apps' deep-link paths.
 */
import { z } from 'zod'

export const PLUS_PATH = '/plus'

/** Where the paywall was opened from (`paywall_viewed.source`). `direct` = no valid source. */
export const paywallSourceSchema = z.enum([
  'profile',
  'ad_notice',
  'ad_label',
  'adblock_prompt',
  'settings',
  'sidebar',
  'price_history',
  'price_alert',
  'direct',
])
export type PaywallSource = z.infer<typeof paywallSourceSchema>

/** Sources a web entry point can put in the URL (`direct` is only inferred). */
export type PaywallEntrySource = Extract<
  PaywallSource,
  'ad_label' | 'adblock_prompt' | 'settings' | 'sidebar' | 'price_history' | 'price_alert'
>

export function plusHref(source: PaywallEntrySource): string {
  return `${PLUS_PATH}?source=${source}`
}

/** `?source=` → a known source, or `direct` when absent/unknown. */
export function parsePaywallSource(raw: string | null | undefined): PaywallSource {
  const parsed = paywallSourceSchema.safeParse(raw)
  return parsed.success ? parsed.data : 'direct'
}
