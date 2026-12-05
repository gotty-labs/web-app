/**
 * Step chart of the price history (Moki `PriceHistoryChart/web`): one stepped line per
 * shown offer, clipped to the chosen range, euros from 0 on the vertical axis and days
 * on the horizontal one. Hovering, or moving the focus with the arrow keys, picks a day:
 * a crosshair marks it and the panel below lists the price of every visible line that
 * day (the latest day when nothing is picked). A single day of history draws one dot per
 * offer. Screen readers get the summary label; the data is in the list that follows.
 */
'use client'

import { useCallback, useState, type KeyboardEvent, type PointerEvent } from 'react'

import type { GamePriceSeries } from '@/lib/domain/models'
import type { Locale } from '@/lib/i18n'

import {
  addDays,
  daysBetween,
  priceOn,
  priceTicks,
  visibleSteps,
  type DayRange,
} from '../utils/history'

/** Series colors (tokens of decision 30), by position; the 6th line is dashed. */
export const SERIES_COLORS = [
  'var(--color-chart-series-1)',
  'var(--color-chart-series-2)',
  'var(--color-chart-series-3)',
  'var(--color-chart-series-4)',
  'var(--color-chart-series-5)',
  'var(--color-chart-series-6)',
] as const
const DASHED_SERIES_INDEX = 5
const DOT_RADIUS = 3

export interface ChartLine {
  line: GamePriceSeries
  label: string
  colorIndex: number
}

/** The plot's measured size: the SVG draws in real pixels, so dots stay round. */
function useElementSize(): [
  (node: HTMLElement | null) => () => void,
  { width: number; height: number },
] {
  const [size, setSize] = useState({ width: 0, height: 0 })
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return () => {}
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, size]
}

export function PriceHistoryChart({
  lines,
  range,
  locale,
  summaryLabel,
  formatAxisPrice,
  formatPrice,
  formatDay,
  formatFullDay,
}: {
  lines: ChartLine[]
  range: DayRange
  locale: Locale
  summaryLabel: string
  formatAxisPrice: (cents: number) => string
  formatPrice: (cents: number) => string
  formatDay: (day: string) => string
  formatFullDay: (day: string) => string
}) {
  const [plotRef, { width, height }] = useElementSize()
  const [activeDay, setActiveDay] = useState<string | null>(null)

  const totalDays = Math.max(daysBetween(range.start, range.end), 0)
  const steps = lines.map((entry) => ({ ...entry, steps: visibleSteps(entry.line, range) }))
  const maxCents = Math.max(0, ...steps.flatMap((entry) => entry.steps.map((s) => s.priceCents)))
  const ticks = priceTicks(maxCents)
  const top = ticks.at(-1) ?? 1

  const x = (day: string) =>
    totalDays === 0 ? width / 2 : (daysBetween(range.start, day) / totalDays) * width
  const y = (cents: number) => height - (cents / top) * height

  const dayAt = (clientX: number, left: number) => {
    const ratio = Math.min(Math.max((clientX - left) / Math.max(width, 1), 0), 1)
    return addDays(range.start, Math.round(ratio * totalDays))
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    setActiveDay(dayAt(event.clientX, event.currentTarget.getBoundingClientRect().left))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = activeDay ?? range.end
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(current, -1),
      ArrowRight: () => addDays(current, 1),
      Home: () => range.start,
      End: () => range.end,
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    const next = move()
    setActiveDay(next < range.start ? range.start : next > range.end ? range.end : next)
  }

  const shownDay = activeDay ?? range.end
  const xLabels =
    totalDays === 0
      ? [range.start]
      : totalDays === 1
        ? [range.start, range.end]
        : [range.start, addDays(range.start, Math.round(totalDays / 2)), range.end]

  return (
    <div className="flex flex-col gap-4">
      <div className="h-price-chart flex w-full shrink-0 gap-2">
        <div
          aria-hidden
          className="text-muted-foreground flex w-10 shrink-0 flex-col-reverse md:w-22 justify-between pb-6 text-micro/4"
        >
          {ticks.map((tick) => (
            <span key={tick} className="-my-2 text-right">
              {formatAxisPrice(tick)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 md:pr-5">
          <div
            ref={plotRef}
            role="img"
            aria-label={summaryLabel}
            tabIndex={0}
            data-testid="chart.price_history"
            onPointerMove={onPointerMove}
            onPointerLeave={() => setActiveDay(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setActiveDay(null)}
            className="focus-visible:ring-ring/50 relative min-h-0 flex-1 rounded-sm outline-none focus-visible:ring-3"
          >
            {width > 0 && height > 0 ? (
              <svg width={width} height={height} className="absolute inset-0 overflow-visible">
                {ticks.map((tick) => (
                  <line
                    key={tick}
                    x1={0}
                    x2={width}
                    y1={y(tick)}
                    y2={y(tick)}
                    className="stroke-border"
                    strokeWidth={1}
                  />
                ))}
                {steps.map(({ line, colorIndex, steps: lineSteps }) => {
                  const color = SERIES_COLORS[colorIndex % SERIES_COLORS.length]
                  const dashed = colorIndex % SERIES_COLORS.length === DASHED_SERIES_INDEX
                  const first = lineSteps[0]
                  if (!first) return null
                  const isDot = lineSteps.length === 1 && first.from === first.to
                  if (isDot) {
                    return (
                      <circle
                        key={line.offerId}
                        cx={x(first.from)}
                        cy={y(first.priceCents)}
                        r={DOT_RADIUS}
                        fill={color}
                      />
                    )
                  }
                  let d = `M${x(first.from)} ${y(first.priceCents)}`
                  lineSteps.forEach((step, index) => {
                    const next = lineSteps[index + 1]
                    d += ` H${x(next ? next.from : step.to)}`
                    if (next) d += ` V${y(next.priceCents)}`
                  })
                  return (
                    <path
                      key={line.offerId}
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth={colorIndex === 0 ? 2.5 : 2}
                      strokeDasharray={dashed ? '4 3' : undefined}
                    />
                  )
                })}
                {activeDay ? (
                  <line
                    x1={x(activeDay)}
                    x2={x(activeDay)}
                    y1={0}
                    y2={height}
                    className="stroke-foreground"
                    strokeWidth={1}
                  />
                ) : null}
              </svg>
            ) : null}
          </div>
          <div aria-hidden className="text-muted-foreground flex h-4 justify-between text-micro/4">
            {xLabels.map((day) => (
              <span key={day}>{formatDay(day)}</span>
            ))}
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className="bg-secondary flex flex-wrap gap-x-3 gap-y-0.5 rounded-md px-2.5 py-2 text-xs"
        lang={locale}
      >
        <span className="font-semibold">{formatFullDay(shownDay)}</span>
        {lines.map(({ line, label }) => {
          const cents = priceOn(line, shownDay)
          return cents === null ? null : (
            <span key={line.offerId} className="text-muted-foreground">
              {label} · {formatPrice(cents)}
            </span>
          )
        })}
      </div>
    </div>
  )
}
