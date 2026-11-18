/**
 * The violet «Gotty Plus» card (Moki «PlusPlanCard»): pixel name on top, a main line
 * (price, or the plan on the status screen) and a caption, with the tilted brand-mark
 * art bleeding off the corner. Its height is a minimum, so zoomed text grows it.
 */
'use client'

import type { ReactNode } from 'react'

import { BrandMark } from '@/components/brand-mark'
import { useDictionary } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

export function PlusPlanCard({
  headline,
  caption,
  loading = false,
  labelId,
  captionSize = 'body',
}: {
  headline?: ReactNode
  caption?: ReactNode
  loading?: boolean
  /** Moki: the paywall's period line is caption (12/16, 75%); the status date line body (14/20, 78%). */
  captionSize?: 'caption' | 'body'
  /** id for the main line, so other controls can reference it. */
  labelId?: string
}) {
  const t = useDictionary().plus

  return (
    <div className="relative flex min-h-(--spacing-plus-card) flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-card bg-(image:--plus-card-gradient) p-4 text-primary-foreground">
      <BrandMark
        pixelated
        wrapperClassName="pointer-events-none absolute -right-7 -bottom-5.5 h-(--spacing-plus-card-art-height) w-(--spacing-plus-card-art-width) -rotate-12 opacity-95"
        sizes="186px"
      />
      <p className="relative font-pixel text-display-large font-semibold">{t['plus.name']}</p>
      <div className="relative flex max-w-3/5 min-w-0 flex-col gap-0.5" aria-live="polite">
        {loading ? (
          // Moki «Paywall cargando»: placeholder bars for the price and the period.
          <div className="flex flex-col gap-2" aria-hidden>
            <div className="h-6 w-33 rounded-sm bg-primary-foreground/28" />
            <div className="h-3 w-27 rounded-sm bg-primary-foreground/18" />
          </div>
        ) : (
          <>
            {headline ? (
              <p id={labelId} className="font-heading text-heading-medium font-bold">
                {headline}
              </p>
            ) : null}
            {caption ? (
              <p
                className={cn(
                  captionSize === 'caption'
                    ? 'text-xs text-primary-foreground/75'
                    : 'text-sm text-primary-foreground/78',
                )}
              >
                {caption}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
