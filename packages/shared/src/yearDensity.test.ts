import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from './events.ts'
import { densityLevel, yearDensity } from './yearDensity.ts'

const timed = (id: string, start: Date, end: Date): CalendarEvent =>
  ({ id, title: id, calendarId: 'c', start: start.toISOString(), end: end.toISOString(), allDay: false }) as CalendarEvent
const allDay = (id: string, start: string, endExclusive: string): CalendarEvent =>
  ({ id, title: id, calendarId: 'c', start, end: endExclusive, allDay: true }) as CalendarEvent

test('counts timed events on their local day and tracks the busiest day', () => {
  const evs = [
    timed('a', new Date(2026, 2, 5, 9), new Date(2026, 2, 5, 10)),
    timed('b', new Date(2026, 2, 5, 13), new Date(2026, 2, 5, 14)),
    timed('c', new Date(2026, 6, 1, 9), new Date(2026, 6, 1, 10)),
  ]
  const { counts, max } = yearDensity(evs, 2026)
  assert.equal(counts['2026-03-05'], 2)
  assert.equal(counts['2026-07-01'], 1)
  assert.equal(max, 2)
})

test('an all-day span counts every day it covers, with an exclusive end', () => {
  const { counts } = yearDensity([allDay('trip', '2026-12-30', '2027-01-02')], 2026)
  assert.equal(counts['2026-12-30'], 1)
  assert.equal(counts['2026-12-31'], 1)
  assert.equal(counts['2027-01-01'], undefined, 'days outside the year are dropped')
})

test('a timed event that crosses midnight counts both days', () => {
  const { counts } = yearDensity([timed('night', new Date(2026, 4, 1, 23), new Date(2026, 4, 2, 1))], 2026)
  assert.equal(counts['2026-05-01'], 1)
  assert.equal(counts['2026-05-02'], 1)
})

test('densityLevel maps counts to 0..4 relative to the maximum', () => {
  assert.equal(densityLevel(0, 4), 0)
  assert.equal(densityLevel(1, 4), 1)
  assert.equal(densityLevel(4, 4), 4)
  assert.equal(densityLevel(2, 8), 1)
  assert.equal(densityLevel(3, 0), 0)
})
