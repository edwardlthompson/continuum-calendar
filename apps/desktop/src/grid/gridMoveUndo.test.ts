import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import { createUndoStack } from '../services/undoStack.ts'
import { gridEditKind, gridMoveUndoEntry } from './gridMoveUndo.ts'

const base: CalendarEvent = {
  id: 'e1',
  calendarId: 'cal-1',
  title: 'Design review',
  start: '2026-09-14T13:00:00.000Z',
  end: '2026-09-14T13:30:00.000Z',
}

test('gridEditKind: same start with a new end is a resize, a new start is a move', () => {
  assert.equal(gridEditKind(base, { ...base, end: '2026-09-14T14:00:00.000Z' }), 'resize')
  assert.equal(
    gridEditKind(base, { ...base, start: '2026-09-14T15:00:00.000Z', end: '2026-09-14T15:30:00.000Z' }),
    'move',
  )
})

test('gridEditKind compares instants, not string formats', () => {
  const sameInstant = { ...base, start: '2026-09-14T15:00:00+02:00' }
  const before = { ...base, start: '2026-09-14T13:00:00.000Z' }
  assert.equal(gridEditKind(before, { ...sameInstant, end: '2026-09-14T14:00:00.000Z' }), 'resize')
})

test('resize undo restores the original end and redo re-applies the new one', async () => {
  const saved: CalendarEvent[] = []
  const resized = { ...base, end: '2026-09-14T14:00:00.000Z' }
  const stack = createUndoStack()
  const entry = gridMoveUndoEntry(base, resized, (e) => void saved.push(e))
  assert.equal(entry.label, 'resize "Design review"')
  stack.push(entry)

  assert.equal((await stack.undo())?.label, 'resize "Design review"')
  assert.equal(saved.at(-1)?.end, base.end)
  assert.equal(stack.canRedo, true)

  await stack.redo()
  assert.equal(saved.at(-1)?.end, resized.end)
  assert.equal(saved.length, 2)
})

test('move undo restores the original start and end together', async () => {
  const saved: CalendarEvent[] = []
  const moved = { ...base, start: '2026-09-14T15:00:00.000Z', end: '2026-09-14T15:30:00.000Z' }
  const entry = gridMoveUndoEntry(base, moved, (e) => void saved.push(e))
  assert.equal(entry.label, 'move "Design review"')
  await entry.undo()
  assert.equal(saved[0]?.start, base.start)
  assert.equal(saved[0]?.end, base.end)
})

test('untitled events get a readable label', () => {
  const entry = gridMoveUndoEntry(
    { ...base, title: '' },
    { ...base, end: '2026-09-14T14:00:00.000Z' },
    () => undefined,
  )
  assert.equal(entry.label, 'resize "event"')
})
