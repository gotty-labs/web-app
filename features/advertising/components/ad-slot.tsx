'use client'

import { cn } from '@/lib/utils'

import type { AdPlacement } from '../config/placements'
import { useAdvertising } from '../hooks/use-advertising'
import { useWideAdViewport } from '../hooks/use-wide-ad-viewport'

import { AdSenseAdUnit } from './adsense-ad-unit'
import { RemoveAdsLink } from './remove-ads-link'

export function AdSlot({
  placement,
  label,
  className,
}: {
  placement: AdPlacement
  label: string
  className?: string
}) {
  const advertising = useAdvertising()
  const wideViewport = useWideAdViewport()
  if (!advertising.enabled || (placement === 'game-detail' && !wideViewport)) return null

  return (
    <aside
      aria-label={label}
      className={cn('flex min-w-0 flex-col gap-2 overflow-hidden', className)}
    >
      {/* Label and link share a line when they fit; otherwise the link wraps below. */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[10px] leading-3.5">
        <p className="text-muted-foreground uppercase">{label}</p>
        <RemoveAdsLink />
      </div>
      {advertising.provider === 'adsense' ? (
        <AdSenseAdUnit placement={placement} configuration={advertising.configuration} />
      ) : null}
    </aside>
  )
}
