/**
 * «{game} · Prices» (card «Precios», §2.6): wide centered dialog from tablet (the window
 * width with a side margin, up to the wide container), bottom sheet below. Focus stays
 * inside; Escape, a click outside and the close button dismiss it and focus returns to
 * «View history». Its data is asked each time it opens (never in the URL), and the
 * range always starts at «1M».
 *
 * States: loading (title + spinner, no range picker) · chart · empty · error with retry ·
 * `403` (no longer Plus) → `onPlusRequired`, which closes it and opens the paywall.
 */
'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { XIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import type { GamePriceHistory } from '@/lib/domain/models'
import { fillTemplate } from '@/lib/i18n/template'
import { useDictionary, useLocale } from '@/lib/i18n/hooks/use-i18n'
import { cn } from '@/lib/utils'

import { getGamePriceHistory, isPlusRequired } from '../services/prices-client'
import {
  formatPrice,
  formatWholeAmount,
  formatPriceDay,
  offerName,
  offerTestId,
} from '../utils/format'
import {
  DEFAULT_HISTORY_RANGE,
  HISTORY_RANGES,
  historyRange,
  summarizeSeries,
  type HistoryRange,
} from '../utils/history'

import { PriceHistoryChart, SERIES_COLORS, type ChartLine } from './price-history-chart'
import { PriceStoreIcon } from './price-store-icon'

type Load =
  { phase: 'loading' } | { phase: 'ready'; history: GamePriceHistory } | { phase: 'error' }

export function PriceHistoryDialog({
  slug,
  gameName,
  open,
  onOpenChange,
  onPlusRequired,
}: {
  slug: string
  gameName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onPlusRequired: () => void
}) {
  const dict = useDictionary()
  const t = dict.prices

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        data-wide=""
        className="prices-sheet gap-0 p-0"
      >
        <DialogHeader className="flex-row items-start justify-between gap-2 p-4 pb-0">
          <DialogTitle
            data-testid="label.price_history.title"
            className="min-w-0 text-base/6 font-medium wrap-anywhere"
          >
            {fillTemplate(t['game.prices.history.title'], { game: gameName })}
          </DialogTitle>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              data-testid="button.price_history.close"
              aria-label={dict.app.actions.close}
            >
              <XIcon />
            </Button>
          </DialogClose>
        </DialogHeader>
        {open ? <PriceHistoryBody slug={slug} onPlusRequired={onPlusRequired} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function PriceHistoryBody({ slug, onPlusRequired }: { slug: string; onPlusRequired: () => void }) {
  const dict = useDictionary()
  const locale = useLocale()
  const t = dict.prices
  const [load, setLoad] = useState<Load>({ phase: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [range, setRange] = useState<HistoryRange>(DEFAULT_HISTORY_RANGE)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const plusRequired = useEffectEvent(onPlusRequired)

  useEffect(() => {
    let active = true
    getGamePriceHistory(slug)
      .then((history) => {
        if (active) setLoad({ phase: 'ready', history })
      })
      .catch((error: unknown) => {
        if (!active) return
        if (isPlusRequired(error)) plusRequired()
        else setLoad({ phase: 'error' })
      })
    return () => {
      active = false
    }
    // A retry bumps `attempt`.
  }, [slug, attempt])

  const body = 'flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-4'

  if (load.phase === 'loading') {
    return (
      <div className={cn(body, 'items-center justify-center py-12')}>
        <Spinner className="text-primary size-6" />
      </div>
    )
  }
  if (load.phase === 'error') {
    return (
      <div className={cn(body, 'items-center py-8 text-center')}>
        <p className="text-muted-foreground text-sm">{dict.app.feed.error}</p>
        <Button
          variant="outline"
          data-testid="button.price_history.retry"
          onClick={() => {
            setLoad({ phase: 'loading' })
            setAttempt((value) => value + 1)
          }}
        >
          {dict.app.actions.retry}
        </Button>
      </div>
    )
  }

  const { history } = load
  const axis = historyRange(history.series, history.firstDate, range)
  if (!axis || history.series.length === 0) {
    return (
      <div className={cn(body, 'py-8 text-center')}>
        <p className="text-muted-foreground text-sm">{t['game.prices.history.empty']}</p>
      </div>
    )
  }

  const price = (cents: number) => formatPrice(cents, locale, t, history.currency)
  const lines: ChartLine[] = history.series.map((line, index) => ({
    line,
    label: offerName(line, t),
    colorIndex: index,
  }))

  return (
    <div className={body}>
      <RadioGroupPrimitive.Root
        value={range}
        onValueChange={(value) => setRange(value as HistoryRange)}
        aria-label={t['game.prices.history.action']}
        data-testid="picker.price_history.range"
        className="bg-card ring-border flex h-10 w-full shrink-0 gap-1 rounded-xl p-1 ring-1 ring-inset"
      >
        {HISTORY_RANGES.map((value) => (
          <RadioGroupPrimitive.Item
            key={value}
            value={value}
            aria-label={t[`game.prices.history.range.a11y.${value}`]}
            className="text-muted-foreground focus-visible:ring-ring/50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground flex h-8 min-w-0 flex-1 items-center justify-center rounded-lg text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3"
          >
            {t[`game.prices.history.range.${value}`]}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>

      <PriceHistoryChart
        lines={lines.filter(({ line }) => !hidden.has(line.offerId))}
        range={axis}
        locale={locale}
        summaryLabel={t['game.prices.history.a11y.chart']}
        formatAxisPrice={(cents) => formatWholeAmount(cents, locale, history.currency)}
        formatPrice={price}
        formatDay={(day) => formatPriceDay(day, locale)}
        formatFullDay={(day) => formatPriceDay(day, locale, true)}
      />

      <ul className="flex flex-wrap gap-2">
        {lines.map(({ line, label, colorIndex }) => {
          const off = hidden.has(line.offerId)
          const current = line.points.at(-1)?.priceCents
          return (
            <li key={line.offerId}>
              <button
                type="button"
                aria-pressed={!off}
                data-testid={`toggle.price_history.series.${offerTestId(line.offerId)}`}
                onClick={() =>
                  setHidden((previous) => {
                    const next = new Set(previous)
                    if (off) next.delete(line.offerId)
                    else next.add(line.offerId)
                    return next
                  })
                }
                className={cn(
                  'bg-secondary focus-visible:ring-ring/50 flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-3',
                  off && 'opacity-(--opacity-disabled)',
                )}
              >
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: SERIES_COLORS[colorIndex % SERIES_COLORS.length] }}
                />
                {current === undefined ? label : `${label} · ${price(current)}`}
              </button>
            </li>
          )
        })}
      </ul>

      <ul className="flex flex-col gap-2.5">
        {history.series.map((line) => {
          const summary = summarizeSeries(line)
          if (!summary) return null
          return (
            <li key={line.offerId} className="flex items-center gap-3">
              <PriceStoreIcon store={line.store} />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-sm font-medium">{offerName(line, t)}</p>
                <p className="text-muted-foreground text-xs">
                  {fillTemplate(t['game.prices.history.summary'], {
                    current: price(summary.currentCents),
                    lowest: price(summary.lowest.priceCents),
                    lowestDate: formatPriceDay(summary.lowest.date, locale),
                    highest: price(summary.highest.priceCents),
                    highestDate: formatPriceDay(summary.highest.date, locale),
                  })}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
