import assert from 'node:assert/strict'
import { test } from 'node:test'

import { freeMonths } from './savings'

const eur = (amount: number) => ({ amountMicros: Math.round(amount * 1_000_000), currency: 'EUR' })

test('paywall-savings-tag: annual vs monthly in the same currency', () => {
  assert.equal(freeMonths(eur(4.99), eur(39.99)), 4)
  assert.equal(freeMonths(eur(4.99), eur(44.99)), 3)
  assert.equal(freeMonths(eur(4.99), eur(47.49)), 2)
  assert.equal(freeMonths(eur(4.99), eur(59.88)), null)
})

test('paywall-savings-tag: no tag for mixed currencies or a single product', () => {
  assert.equal(freeMonths(eur(4.99), { amountMicros: 39_990_000, currency: 'USD' }), null)
  assert.equal(freeMonths(null, eur(39.99)), null)
  assert.equal(freeMonths(eur(4.99), null), null)
})

test('paywall-savings-tag: no tag without numeric amounts', () => {
  assert.equal(freeMonths({ amountMicros: null, currency: 'EUR' }, eur(39.99)), null)
  assert.equal(freeMonths(eur(4.99), { amountMicros: null, currency: 'EUR' }), null)
})

test('rounds down with a tenth-of-a-month tolerance', () => {
  // 12 − 8.5 = 3.5 → 3
  assert.equal(freeMonths(eur(10), eur(85)), 3)
  // 12 − 8.1 = 3.9 → 4
  assert.equal(freeMonths(eur(10), eur(81)), 4)
})
