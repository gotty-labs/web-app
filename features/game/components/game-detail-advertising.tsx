/**
 * Ad provider of the public game page, gated by the paid plan resolved in the browser
 * (see `usePublicAdsDisabled`). Its «Remove ads» links are plain links to
 * `/plus?source=ad_label`: this page never opens auth nor creates sessions.
 */
'use client'

import type { ReactNode } from 'react'

import { AdvertisingProvider } from '@/features/advertising'
import { usePublicAdsDisabled } from '@/features/subscription'

export function GameDetailAdvertising({ children }: { children: ReactNode }) {
  const disabled = usePublicAdsDisabled()
  return <AdvertisingProvider disabled={disabled}>{children}</AdvertisingProvider>
}
