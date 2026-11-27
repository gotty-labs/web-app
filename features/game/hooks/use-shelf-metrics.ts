/**
 * Measures how many showcase boxes fit across a shelf. The box width and the gap come
 * from the design tokens through two invisible probes (so the responsive token switch
 * stays in CSS); the container width from a `ResizeObserver`.
 *
 * `fit` is the number of whole boxes that fit (at least 1). Until the first measure it
 * is `null`, and callers render their compact fallback.
 */
'use client'

import { useCallback, useState } from 'react'

export interface ShelfMetrics {
  /** Container width, box width and gap in CSS pixels. */
  width: number
  box: number
  gap: number
  fit: number
}

export function useShelfMetrics() {
  const [metrics, setMetrics] = useState<ShelfMetrics | null>(null)

  const ref = useCallback((container: HTMLDivElement | null) => {
    if (!container) return
    const boxProbe = container.querySelector<HTMLElement>('[data-shelf-probe="box"]')
    const gapProbe = container.querySelector<HTMLElement>('[data-shelf-probe="gap"]')
    if (!boxProbe || !gapProbe) return

    const measure = () => {
      const width = container.clientWidth
      const box = boxProbe.offsetWidth
      const gap = gapProbe.offsetWidth
      if (width <= 0 || box <= 0) return
      const fit = Math.max(1, Math.floor((width + gap) / (box + gap)))
      setMetrics((current) =>
        current &&
        current.width === width &&
        current.box === box &&
        current.gap === gap
          ? current
          : { width, box, gap, fit },
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(boxProbe)
    return () => observer.disconnect()
  }, [])

  return { ref, metrics }
}
