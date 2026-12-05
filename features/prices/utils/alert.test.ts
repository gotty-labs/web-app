import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { GamePrices } from '@/lib/domain/models'

import { alertOffers, centsToAmountInput, parseAmountInput } from './alert'

const offer = (offerId: string, store: string, keyPlatform: string | null = null) => ({
  offerId,
  store,
  storeName: store,
  keyPlatform,
  priceCents: 1999,
  regularPriceCents: null,
  discountPercent: null,
  discountEndsAt: null,
  priceDate: '2026-12-01',
  url: 'https://example.com',
})

const prices = (official: string[], keys: string[], alert: GamePrices['alert'] = null) =>
  ({
    country: 'ES',
    currency: 'EUR',
    lastUpdatedOn: '2026-12-01',
    groups: [
      { group: 'official', offers: official.map((id) => offer(id, id)), searchLinks: [] },
      { group: 'keys', offers: keys.map((id) => offer(id, 'eneba', 'steam')), searchLinks: [] },
    ],
    lowestRecorded: null,
    historyFirstDate: null,
    alert,
  }) satisfies GamePrices

test('create: official offers on, keys off', () => {
  const options = alertOffers(prices(['steam'], ['eneba:steam']))
  assert.deepEqual(
    options.map((o) => [o.offerId, o.initiallyOn]),
    [
      ['steam', true],
      ['eneba:steam', false],
    ],
  )
})

test('create without official offers: keys on', () => {
  const options = alertOffers(prices([], ['eneba:steam']))
  assert.equal(options[0].initiallyOn, true)
})

test('edit: saved offers on, saved ones missing from the block appended', () => {
  const alert: GamePrices['alert'] = {
    gameId: 'g',
    slug: 's',
    name: 'n',
    cover: null,
    offers: [
      {
        offerId: 'eneba:steam',
        store: 'eneba',
        storeName: 'Eneba',
        keyPlatform: 'steam',
        priceCents: 999,
      },
      {
        offerId: 'kinguin:steam',
        store: 'kinguin',
        storeName: 'Kinguin',
        keyPlatform: 'steam',
        priceCents: null,
      },
    ],
    condition: 'any_drop',
    targetPriceCents: null,
    status: 'active',
    currentLowest: null,
    updatedAt: '2026-12-01T00:00:00Z',
  }
  const options = alertOffers(prices(['steam'], ['eneba:steam'], alert))
  assert.deepEqual(
    options.map((o) => [o.offerId, o.initiallyOn, o.priceCents]),
    [
      ['steam', false, 1999],
      ['eneba:steam', true, 1999],
      ['kinguin:steam', true, null],
    ],
  )
})

test('amount field: comma or dot, up to 2 decimals', () => {
  assert.equal(parseAmountInput('9,99'), 999)
  assert.equal(parseAmountInput('19.5'), 1950)
  assert.equal(parseAmountInput(' 20 '), 2000)
  assert.equal(parseAmountInput('0,01'), 1)
  assert.equal(parseAmountInput('1,999'), null)
  assert.equal(parseAmountInput('abc'), null)
  assert.equal(parseAmountInput(''), null)
  assert.equal(centsToAmountInput(999, 'es'), '9,99')
  assert.equal(centsToAmountInput(123456, 'en'), '1234.56')
})
