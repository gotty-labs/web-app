/**
 * «Remove ads» next to the «Ads» label of every unit. A real link to
 * `/plus?source=ad_label` (so the public game page needs no session logic); in the app
 * zone the provider's handler takes over to send guests through the auth prompt first.
 */
'use client'

import Link from 'next/link'

import { plusHref } from '@/lib/config/paywall'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { useGoPlus } from '../hooks/use-go-plus'

export function RemoveAdsLink({ className }: { className?: string }) {
  const goPlus = useGoPlus()
  const label = useDictionary().plus['ads.remove-ads']

  return (
    <Link
      href={plusHref('ad_label')}
      onClick={(event) => {
        if (!goPlus) return
        event.preventDefault()
        goPlus('ad_label')
      }}
      className={cn(
        'rounded-sm font-semibold text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {label}
    </Link>
  )
}
