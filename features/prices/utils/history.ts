/**
 * Price history math (§2.6, §4.1.3). Pure functions over the full history the backend
 * serves; the range is applied here, so changing it never asks again.
 *
 * Each series holds its first record and every day its price changed; a price holds
 * until the next point, up to `lastDate`. A range ends on the latest `lastDate` of the
 * shown series and starts 1, 3, 6 or 12 months earlier, never before the first record.
 * Days are `YYYY-MM-DD` strings, compared as strings (ISO order) and stepped with Luxon.
 */
import { DateTime } from 'luxon'

import type { GamePricePoint, GamePriceSeries } from '@/lib/domain/models'

export const HISTORY_RANGES = ['1m', '3m', '6m', '1y', 'all'] as const
export type HistoryRange = (typeof HISTORY_RANGES)[number]
export const DEFAULT_HISTORY_RANGE: HistoryRange = '1m'

const RANGE_MONTHS: Record<Exclude<HistoryRange, 'all'>, number> = {
  '1m': 1,
  '3m': 3,
  '6m': 6,
  '1y': 12,
}

const DAY_FORMAT = 'yyyy-MM-dd'

function toDay(date: DateTime): string {
  return date.toFormat(DAY_FORMAT)
}

function fromDay(day: string): DateTime {
  return DateTime.fromISO(day, { zone: 'utc' })
}

export function addDays(day: string, days: number): string {
  return toDay(fromDay(day).plus({ days }))
}

/** Whole days from `from` to `to` (0 when equal). */
export function daysBetween(from: string, to: string): number {
  return Math.round(fromDay(to).diff(fromDay(from), 'days').days)
}

export interface DayRange {
  start: string
  end: string
}

/** The axis of a range: `null` when no series has a record. */
export function historyRange(
  series: readonly GamePriceSeries[],
  firstDate: string | null,
  range: HistoryRange,
): DayRange | null {
  const first = firstDate ?? series.flatMap((line) => line.points.map((p) => p.date)).sort()[0]
  const end = series
    .map((line) => line.lastDate)
    .sort()
    .at(-1)
  if (!first || !end) return null
  if (range === 'all') return { start: first, end }
  const start = toDay(fromDay(end).minus({ months: RANGE_MONTHS[range] }))
  return { start: start < first ? first : start, end }
}

/** Price of a series on `day`, or `null` outside its records. */
export function priceOn(line: GamePriceSeries, day: string): number | null {
  if (line.points.length === 0 || day < line.points[0].date || day > line.lastDate) return null
  let price: number | null = null
  for (const point of line.points) {
    if (point.date > day) break
    price = point.priceCents
  }
  return price
}

export interface StepSegment {
  from: string
  to: string
  priceCents: number
}

/**
 * The visible steps of a series inside a range: each price from the day it starts
 * (or the range start) to the day before the next change (or its `lastDate` / the
 * range end). Empty when the series has no record inside the range.
 */
export function visibleSteps(line: GamePriceSeries, range: DayRange): StepSegment[] {
  const end = line.lastDate < range.end ? line.lastDate : range.end
  const steps: StepSegment[] = []
  line.points.forEach((point, index) => {
    const next: GamePricePoint | undefined = line.points[index + 1]
    const stepEnd = next ? addDays(next.date, -1) : line.lastDate
    const from = point.date < range.start ? range.start : point.date
    const to = stepEnd < end ? stepEnd : end
    if (from <= to) steps.push({ from, to, priceCents: point.priceCents })
  })
  return steps
}

export interface SeriesSummary {
  currentCents: number
  lowest: { priceCents: number; date: string }
  highest: { priceCents: number; date: string }
}

/** Current, lowest and highest of the WHOLE history (ties: the earliest day). */
export function summarizeSeries(line: GamePriceSeries): SeriesSummary | null {
  const [first, ...rest] = line.points
  if (!first) return null
  let lowest = { priceCents: first.priceCents, date: first.date }
  let highest = lowest
  for (const point of rest) {
    if (point.priceCents < lowest.priceCents) lowest = point
    if (point.priceCents > highest.priceCents) highest = point
  }
  return { currentCents: line.points.at(-1)?.priceCents ?? first.priceCents, lowest, highest }
}

/**
 * Y axis: from 0 to a round euro ceiling over `maxCents`, split in three equal steps
 * (1, 2, 2.5 or 5 × 10ⁿ euros), like the designed «0 € · 10 € · 20 € · 30 €».
 */
export function priceTicks(maxCents: number, intervals = 3): number[] {
  const rawStep = Math.max(maxCents, 1) / intervals
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const step =
    [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((value) => value >= rawStep) ??
    10 * magnitude
  const rounded = Math.max(100, Math.ceil(step / 100) * 100)
  return Array.from({ length: intervals + 1 }, (_, index) => index * rounded)
}
