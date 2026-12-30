import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import { restoreRows } from './duplicateRestore.ts'

function ev(id: string, title: string, extra: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id,
    calendarId: 'local',
    source: 'local',
    title,
    start: '2026-03-01T09:00:00',
    end: '2026-03-01T10:00:00',
    allDay: false,
    ...extra,
  } as CalendarEvent
}

test('restoreRows adds removed rows back to the store', () => {
  const current = [ev('a', 'A')]
  const restored = restoreRows(current, [ev('b', 'B')])
  assert.deepEqual(restored.map((e) => e.id).sort(), ['a', 'b'])
})

test('restoreRows does not duplicate a row that is still present', () => {
  const current = [ev('a', 'A old')]
  const restored = restoreRows(current, [ev('a', 'A new')])
  assert.equal(restored.length, 1)
  assert.equal(restored[0].title, 'A new')
})

test('restoreRows keeps same-id rows from different calendars distinct', () => {
  const current = [ev('x', 'Work', { calendarId: 'work' })]
  const restored = restoreRows(current, [ev('x', 'Home', { calendarId: 'home' })])
  assert.equal(restored.length, 2)
})

test('restoreRows of nothing returns the current rows unchanged', () => {
  const current = [ev('a', 'A'), ev('b', 'B')]
  assert.deepEqual(restoreRows(current, []), current)
})

test('restoreRows does not mutate its inputs', () => {
  const current = [ev('a', 'A')]
  const before = JSON.stringify(current)
  restoreRows(current, [ev('b', 'B')])
  assert.equal(JSON.stringify(current), before)
})
