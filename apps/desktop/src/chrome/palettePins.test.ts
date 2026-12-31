import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parsePalettePins, sortPinnedFirst, togglePalettePin } from './palettePins.ts'

test('parse ignores missing, malformed, and non-string entries', () => {
  assert.deepEqual(parsePalettePins(null), [])
  assert.deepEqual(parsePalettePins('not json'), [])
  assert.deepEqual(parsePalettePins('{"a":1}'), [])
  assert.deepEqual(parsePalettePins('["week",3,"","week","month"]'), ['week', 'month'])
})

test('toggle adds then removes an id', () => {
  const once = togglePalettePin([], 'week')
  assert.deepEqual(once, ['week'])
  assert.deepEqual(togglePalettePin(once, 'month'), ['week', 'month'])
  assert.deepEqual(togglePalettePin(['week', 'month'], 'week'), ['month'])
})

test('sortPinnedFirst puts pins first in pin order and keeps the rest stable', () => {
  const cmds = [{ id: 'agenda' }, { id: 'week' }, { id: 'month' }, { id: 'year' }]
  assert.deepEqual(
    sortPinnedFirst(cmds, ['year', 'week']).map((c) => c.id),
    ['year', 'week', 'agenda', 'month'],
  )
})

test('sortPinnedFirst with no pins keeps the original order and does not mutate input', () => {
  const cmds = [{ id: 'b' }, { id: 'a' }]
  assert.deepEqual(sortPinnedFirst(cmds, []).map((c) => c.id), ['b', 'a'])
  assert.deepEqual(cmds.map((c) => c.id), ['b', 'a'])
})
