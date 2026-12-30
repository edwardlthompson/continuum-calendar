import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SAVE_STAMP_COMMAND, filterPaletteCommands, PALETTE_COMMANDS, stampPaletteCommands } from './paletteCommands.ts'

test('empty query returns all commands', () => {
  assert.equal(filterPaletteCommands('').length, PALETTE_COMMANDS.length)
})

test('filter by label', () => {
  const hits = filterPaletteCommands('week')
  assert.equal(hits[0]?.id, 'week')
  assert.ok(hits.some((h) => h.id === 'print-week'))
})

test('no match is empty', () => {
  assert.deepEqual(filterPaletteCommands('zzzz'), [])
})

test('does not parse event titles as commands', () => {
  assert.deepEqual(filterPaletteCommands('Team sync'), [])
  assert.deepEqual(filterPaletteCommands('Doctor at 9'), [])
})

test('palette offers a print command', () => {
  assert.ok(PALETTE_COMMANDS.some((c) => c.id === 'print'))
  assert.deepEqual(
    filterPaletteCommands('print').map((c) => c.id),
    ['print', 'print-agenda', 'print-week'],
  )
})

test('palette offers a weekly print sheet command', () => {
  assert.deepEqual(filterPaletteCommands('weekly sheet').map((c) => c.id), ['print-week'])
})

test('stamps become insert commands and the save command is offered separately', () => {
  const cmds = stampPaletteCommands([{ id: 'stamp_1', name: 'Dentist' }])
  assert.deepEqual(cmds, [{ id: 'stamp:stamp_1', label: 'Insert stamp: Dentist' }])
  assert.equal(filterPaletteCommands('dentist', cmds).length, 1)
  assert.equal(filterPaletteCommands('stamp', [...PALETTE_COMMANDS, SAVE_STAMP_COMMAND]).length, 1)
})

test('palette offers a print agenda sheet command', () => {
  assert.ok(PALETTE_COMMANDS.some((c) => c.id === 'print-agenda'))
  assert.deepEqual(
    filterPaletteCommands('print agenda').map((c) => c.id),
    ['print-agenda'],
  )
})
