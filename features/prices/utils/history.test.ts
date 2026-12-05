import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { GamePriceSeries } from '@/lib/domain/models'

import { historyRange, priceOn, priceTicks, summarizeSeries, visibleSteps } from './history'

const series = (points: [string, number][], lastDate: string): GamePriceSeries => ({
  offerId: 'steam',
  store: 'steam',
  storeName: 'Steam',
  keyPlatform: null,
  lastDate,
  points: points.map(([date, priceCents]) => ({ date, priceCents })),
})

const ps = series(
  [
    ['2026-01-10', 1999],
    ['2026-11-01', 999],
  ],
  '2026-11-11',
)

test('price-history-range: ends on the last price and never starts before the first', () => {
  assert.deepEqual(historyRange([ps], '2026-01-10', '1m'), {
    start: '2026-10-11',
    end: '2026-11-11',
  })
  assert.deepEqual(historyRange([ps], '2026-01-10', '1y'), {
    start: '2026-01-10',
    end: '2026-11-11',
  })
  assert.deepEqual(historyRange([ps], '2026-01-10', 'all'), {
    start: '2026-01-10',
    end: '2026-11-11',
  })
  assert.equal(historyRange([], null, '1m'), null)
})

test('price-history-steps: prices hold until the next change, clipped to the range', () => {
  const range = { start: '2026-10-11', end: '2026-11-11' }
  assert.deepEqual(visibleSteps(ps, range), [
    { from: '2026-10-11', to: '2026-10-31', priceCents: 1999 },
    { from: '2026-11-01', to: '2026-11-11', priceCents: 999 },
  ])
  assert.equal(priceOn(ps, '2026-10-31'), 1999)
  assert.equal(priceOn(ps, '2026-11-01'), 999)
  assert.equal(priceOn(ps, '2026-11-12'), null)
  assert.equal(priceOn(ps, '2026-01-09'), null)
})

test('price-history-single-day: one record is one visible step', () => {
  const single = series([['2026-11-11', 0]], '2026-11-11')
  const range = historyRange([single], '2026-11-11', '6m')
  assert.deepEqual(range, { start: '2026-11-11', end: '2026-11-11' })
  assert.deepEqual(visibleSteps(single, range!), [
    { from: '2026-11-11', to: '2026-11-11', priceCents: 0 },
  ])
})

test('price-history-summary: whole history, earliest day on ties', () => {
  const line = series(
    [
      ['2026-11-01', 1999],
      ['2026-11-03', 999],
      ['2026-11-05', 1999],
      ['2026-11-07', 999],
    ],
    '2026-11-11',
  )
  assert.deepEqual(summarizeSeries(line), {
    currentCents: 999,
    lowest: { priceCents: 999, date: '2026-11-03' },
    highest: { priceCents: 1999, date: '2026-11-01' },
  })
})

test('price-history-ticks: three round euro steps from 0', () => {
  assert.deepEqual(priceTicks(2499), [0, 1000, 2000, 3000])
  assert.deepEqual(priceTicks(999), [0, 500, 1000, 1500])
  assert.deepEqual(priceTicks(0), [0, 100, 200, 300])
})
