'use client'

import Script from 'next/script'
import { createContext, useMemo, type ReactNode } from 'react'

import { env } from '@/lib/config/env'

import { adBlockDetectionStore } from '../stores/adblock-store'

export interface AdSenseConfiguration {
  clientId: string
  inFeedSlotId?: string
  inFeedLayoutKey?: string
  feedCardSlotId: string
  sectionDetailCardSlotId: string
  sidebarSlotId: string
  gameDetailSlotId: string
}

export type AdvertisingState =
  { enabled: false } | { enabled: true; provider: 'adsense'; configuration: AdSenseConfiguration }

export const AdvertisingContext = createContext<AdvertisingState>({ enabled: false })

/** Entry points to the paid plan rendered by ad surfaces (the ad label, the AdBlock notice). */
export type GoPlusSource = 'ad_label' | 'adblock_prompt'

/**
 * Optional handler for those entry points. The app zone provides one (guests get the
 * auth prompt first); without it — the public game page — they are plain links.
 */
export const AdvertisingGoPlusContext = createContext<((source: GoPlusSource) => void) | null>(null)

function getAdvertisingState(disabled: boolean): AdvertisingState {
  const config = env.advertising.adsense
  if (
    disabled ||
    !env.advertising.enabled ||
    env.advertising.provider !== 'adsense' ||
    !config.clientId ||
    !config.feedCardSlotId ||
    !config.sectionDetailCardSlotId ||
    !config.sidebarSlotId ||
    !config.gameDetailSlotId
  ) {
    return { enabled: false }
  }

  return {
    enabled: true,
    provider: 'adsense',
    configuration: {
      clientId: config.clientId,
      inFeedSlotId: config.inFeedSlotId,
      inFeedLayoutKey: config.inFeedLayoutKey,
      feedCardSlotId: config.feedCardSlotId,
      sectionDetailCardSlotId: config.sectionDetailCardSlotId,
      sidebarSlotId: config.sidebarSlotId,
      gameDetailSlotId: config.gameDetailSlotId,
    },
  }
}

/**
 * Provider-neutral ad gate. `disabled` is deliberately independent from AdSense: a
 * subscribed member (or a member whose plan is still being resolved) passes it and no
 * provider script, slot or AdBlock detection is mounted.
 */
export function AdvertisingProvider({
  children,
  disabled = false,
  onGoPlus = null,
}: {
  children: ReactNode
  disabled?: boolean
  onGoPlus?: ((source: GoPlusSource) => void) | null
}) {
  const state = useMemo(() => getAdvertisingState(disabled), [disabled])

  return (
    <AdvertisingGoPlusContext value={onGoPlus}>
      <AdvertisingContext value={state}>
        {state.enabled ? (
          <Script
            id="gotty-ad-provider"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${state.configuration.clientId}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
            onReady={adBlockDetectionStore.reportScriptLoaded}
            onError={adBlockDetectionStore.reportScriptBlocked}
          />
        ) : null}
        {children}
      </AdvertisingContext>
    </AdvertisingGoPlusContext>
  )
}
