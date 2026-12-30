import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addMonthsKey, resolveHotkey, stepEventIndex } from './hotkeyKeymap.ts'

const k = (key: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({ key, ...extra })

test('single letters map to the documented actions', () => {
  assert.equal(resolveHotkey(k('c'), false), 'create')
  assert.equal(resolveHotkey(k('C'), false), 'create')
  assert.equal(resolveHotkey(k('n'), false), 'nextPeriod')
  assert.equal(resolveHotkey(k('p'), false), 'prevPeriod')
  assert.equal(resolveHotkey(k('j'), false), 'nextEvent')
  assert.equal(resolveHotkey(k('k'), false), 'prevEvent')
  assert.equal(resolveHotkey(k('?'), false), 'help')
  assert.equal(resolveHotkey(k('/'), false), 'search')
  assert.equal(resolveHotkey(k('F'), false), 'search')
  assert.equal(resolveHotkey(k('g'), false), 'jump')
  assert.equal(resolveHotkey(k('t'), false), 'today')
})

test('number keys select views', () => {
  assert.equal(resolveHotkey(k('1'), false), 'view:agenda')
  assert.equal(resolveHotkey(k('4'), false), 'view:year')
})

test('Ctrl/Cmd+K opens the palette even while typing; other modifiers are ignored', () => {
  assert.equal(resolveHotkey(k('k', { ctrlKey: true }), true), 'palette')
  assert.equal(resolveHotkey(k('K', { metaKey: true }), false), 'palette')
  assert.equal(resolveHotkey(k('c', { ctrlKey: true }), false), null)
  assert.equal(resolveHotkey(k('t', { altKey: true }), false), null)
})

test('plain letters do nothing while typing in a field', () => {
  assert.equal(resolveHotkey(k('c'), true), null)
  assert.equal(resolveHotkey(k('j'), true), null)
})

test('unknown keys return null', () => {
  assert.equal(resolveHotkey(k('x'), false), null)
  assert.equal(resolveHotkey(k('Enter'), false), null)
})

test('addMonthsKey clamps to the end of shorter months and crosses years', () => {
  assert.equal(addMonthsKey('2026-01-31', 1), '2026-02-28')
  assert.equal(addMonthsKey('2028-01-31', 1), '2028-02-29')
  assert.equal(addMonthsKey('2026-12-15', 1), '2027-01-15')
  assert.equal(addMonthsKey('2026-03-10', -4), '2025-11-10')
})

test('stepEventIndex walks forward and backward through sorted starts', () => {
  const at = (h: number, d = 1) => new Date(2026, 2, d, h).getTime()
  const starts = [at(9), at(13), at(8, 2)]
  assert.equal(stepEventIndex(starts, at(9), 1), 1)
  assert.equal(stepEventIndex(starts, at(9), -1), -1)
  assert.equal(stepEventIndex(starts, at(8, 2), 1), -1)
  assert.equal(stepEventIndex(starts, at(8, 2), -1), 1)
  assert.equal(stepEventIndex([], at(9), 1), -1)
})

test('Ctrl/Cmd+Z undoes and Ctrl+Y or Ctrl+Shift+Z redoes, outside text fields only', () => {
  assert.equal(resolveHotkey(k('z', { ctrlKey: true }), false), 'undo')
  assert.equal(resolveHotkey(k('y', { metaKey: true }), false), 'redo')
  assert.equal(resolveHotkey({ key: 'Z', ctrlKey: true, shiftKey: true }, false), 'redo')
  assert.equal(resolveHotkey(k('z', { ctrlKey: true }), true), null)
})
