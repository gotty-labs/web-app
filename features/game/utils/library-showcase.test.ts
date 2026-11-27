import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { GameConsole, GameLibrary } from '@/lib/domain/models'

import {
  boxPendants,
  libraryShelfOf,
  parseShelfParam,
  progressFigures,
  wishlistShelfOf,
} from './library-showcase'

const console_ = (id: string): GameConsole => ({
  id,
  name: id.toUpperCase(),
  media: { image: `https://cdn.test/${id}.png`, color: '#000000' },
})

function game(
  platforms: string[],
  state: GameLibrary['progress']['state'] = 'IN_PROGRESS',
): Pick<GameLibrary, 'platforms' | 'progress'> {
  return { platforms: platforms.map(console_), progress: { status: 'SAVED', state } }
}

test('without a saved selection every console of the game hangs, capped at 2 + «+N»', () => {
  const result = boxPendants(game(['ps5', 'switch', 'xbox', 'pc', 'mac']), [])
  assert.equal(result.kind, 'consoles')
  if (result.kind !== 'consoles') return
  assert.deepEqual(
    result.discs.map((disc) => disc.id),
    ['ps5', 'switch'],
  )
  assert.equal(result.more, 3)
})

test('with a selection only its consoles hang, in backend order', () => {
  const result = boxPendants(game(['pc', 'switch', 'xbox', 'ps5']), ['ps5', 'switch'])
  assert.equal(result.kind, 'consoles')
  if (result.kind !== 'consoles') return
  assert.deepEqual(
    result.discs.map((disc) => disc.id),
    ['switch', 'ps5'],
  )
  assert.equal(result.more, 0)
})

test('three candidates show three discs, never «+N»', () => {
  const result = boxPendants(game(['a', 'b', 'c']), [])
  assert.equal(result.kind === 'consoles' && result.discs.length, 3)
  assert.equal(result.kind === 'consoles' && result.more, 0)
})

test('a selection without any of the game consoles shows the unavailable disc', () => {
  assert.equal(boxPendants(game(['pc']), ['ps5', 'switch']).kind, 'unavailable')
})

test('games without consoles hang nothing; completed games hang the rosette', () => {
  assert.equal(boxPendants(game([]), ['ps5']).kind, 'none')
  assert.equal(boxPendants(game(['ps5'], 'COMPLETED'), []).kind, 'completed')
})

test('shelf grouping follows the progress state and the release status', () => {
  assert.equal(libraryShelfOf('IN_PROGRESS'), 'playing')
  assert.equal(libraryShelfOf('BLOCKED'), 'playing')
  assert.equal(libraryShelfOf('NOT_STARTED'), 'not-started')
  assert.equal(libraryShelfOf('COMPLETED'), 'completed')
  assert.equal(wishlistShelfOf('RELEASED'), 'released')
  assert.equal(wishlistShelfOf('EARLY_ACCESS'), 'released')
  assert.equal(wishlistShelfOf('CANCELLED'), 'upcoming')
  assert.equal(wishlistShelfOf('BETA'), 'upcoming')
})

test('progress figures use minutes played over the total estimate, clamped', () => {
  const base = { progress: { status: 'SAVED' as const, state: 'IN_PROGRESS' as const } }
  assert.deepEqual(progressFigures({ ...base, progress: { ...base.progress, duration: 90 } }), {
    hoursPlayed: 1.5,
  })
  const figures = progressFigures({
    progress: { ...base.progress, duration: 600 },
    timeToBeat: { total: 36_000 },
  })
  assert.equal(figures.totalHours, 10)
  assert.equal(figures.percent, 100)
  const completed = progressFigures({
    progress: { status: 'SAVED', state: 'COMPLETED', duration: 60 },
    timeToBeat: { total: 36_000 },
  })
  assert.equal(completed.percent, 100)
})

test('only known Library groups are accepted as ?shelf=', () => {
  assert.equal(parseShelfParam('not-started'), 'not-started')
  assert.equal(parseShelfParam('upcoming'), undefined)
  assert.equal(parseShelfParam(['playing']), undefined)
})
