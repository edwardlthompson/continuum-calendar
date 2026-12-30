import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from './events.ts'
import { expandRecurringEvents } from './recurrenceExpand.ts'

const base: CalendarEvent = {
  id: 'evt',
  title: 'Standup',
  start: new Date(2026, 2, 2, 9, 30).toISOString(),
  end: new Date(2026, 2, 2, 10, 0).toISOString(),
  allDay: false,
  source: 'local',
  calendarId: 'cal',
} as CalendarEvent

const localStart = (iso: string) => {
  const d = new Date(iso)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]
}

test('timed DAILY series keeps 09:30 local on every occurrence (no drift to midnight)', () => {
  const out = expandRecurringEvents(
    [{ ...base, recurrence: ['RRULE:FREQ=DAILY;COUNT=4'] }],
    new Date(2026, 2, 1),
    new Date(2026, 3, 30),
  )
  assert.equal(out.length, 4)
  for (const occ of out) assert.deepEqual(localStart(occ.start), [...localStart(occ.start).slice(0, 3), 9, 30])
  assert.deepEqual(localStart(out[3].start), [2026, 3, 5, 9, 30])
})

test('wall-clock time is preserved across a DST-style month boundary', () => {
  const out = expandRecurringEvents(
    [{ ...base, recurrence: ['RRULE:FREQ=WEEKLY'] }],
    new Date(2026, 2, 1),
    new Date(2026, 3, 30),
  )
  for (const occ of out) assert.equal(localStart(occ.start)[3], 9)
  assert.ok(out.length >= 8)
})

test('WEEKLY BYDAY multi-weekday and INTERVAL produce the correct occurrence ids', () => {
  const out = expandRecurringEvents(
    [{ ...base, recurrence: ['RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE'] }],
    new Date(2026, 2, 1),
    new Date(2026, 2, 31),
  )
  assert.deepEqual(
    out.map(o => localStart(o.start)[2]),
    [2, 4, 16, 18, 30],
  )
  assert.ok(out[0].id.startsWith('evt::'))
})

test('exceptions skip the matching occurrence day', () => {
  const out = expandRecurringEvents(
    [{ ...base, recurrence: ['RRULE:FREQ=DAILY;COUNT=3'], recurrenceExceptions: ['2026-03-03'] }],
    new Date(2026, 2, 1),
    new Date(2026, 2, 31),
  )
  assert.deepEqual(out.map(o => localStart(o.start)[2]), [2, 4])
})

test('timed occurrence end keeps the original duration in wall-clock time', () => {
  const out = expandRecurringEvents(
    [{ ...base, recurrence: ['RRULE:FREQ=DAILY;COUNT=2'] }],
    new Date(2026, 2, 1),
    new Date(2026, 2, 31),
  )
  const dur = new Date(out[1].end).getTime() - new Date(out[1].start).getTime()
  assert.equal(dur, 30 * 60 * 1000)
})

test('events outside the window are not returned and non-recurring events pass through', () => {
  const plain = { ...base, id: 'one', recurrence: undefined }
  const out = expandRecurringEvents(
    [plain, { ...base, recurrence: ['RRULE:FREQ=DAILY;COUNT=2'] }],
    new Date(2026, 4, 1),
    new Date(2026, 4, 31),
  )
  assert.equal(out.length, 1)
  assert.equal(out[0].id, 'one')
})
