import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import {
  eventContentKey,
  filterIncomingIcsEvents,
  findImportedBirthdayEvents,
  planDuplicateCleanup,
  tombstoneTargets,
} from './duplicateEvents.ts'

function ev(partial: Partial<CalendarEvent> & Pick<CalendarEvent, 'id'>): CalendarEvent {
  return {
    calendarId: 'primary',
    title: 'Standup',
    start: '2026-03-02T10:00:00.000Z',
    end: '2026-03-02T10:30:00.000Z',
    allDay: false,
    source: 'google',
    ...partial,
  } as CalendarEvent
}

test('same event from Google and ICS shares a content key regardless of id and calendar', () => {
  const google = ev({ id: 'g1', calendarId: 'real@gmail.com' })
  const ics = ev({ id: 'abc@google.com', calendarId: 'ics-import', source: 'ics_import', title: '  standup  ' })
  assert.equal(eventContentKey(google), eventContentKey(ics))
})

test('different times, all-day flag, or recurrence are not duplicates', () => {
  const base = ev({ id: 'a' })
  assert.notEqual(eventContentKey(base), eventContentKey(ev({ id: 'b', start: '2026-03-02T11:00:00.000Z' })))
  assert.notEqual(eventContentKey(base), eventContentKey(ev({ id: 'c', allDay: true, start: '2026-03-02', end: '2026-03-03' })))
  assert.notEqual(eventContentKey(base), eventContentKey(ev({ id: 'd', recurrence: ['RRULE:FREQ=DAILY'] })))
})

test('plan keeps the Google copy and marks the ICS copy for local removal', () => {
  const events = [
    ev({ id: 'ics1', calendarId: 'ics-import', source: 'ics_import' }),
    ev({ id: 'g1', calendarId: 'real@gmail.com' }),
    ev({ id: 'solo', title: 'Lunch', start: '2026-03-03T12:00:00.000Z', end: '2026-03-03T13:00:00.000Z' }),
  ]
  const plan = planDuplicateCleanup(events)
  assert.equal(plan.groupCount, 1)
  assert.deepEqual(plan.remove.map((e) => e.id), ['ics1'])
  assert.equal(plan.googleCopies, 0)
})

test('Google-only duplicates are counted but never marked for local removal', () => {
  const events = [ev({ id: 'g1' }), ev({ id: 'g2', calendarId: 'other@gmail.com' })]
  const plan = planDuplicateCleanup(events)
  assert.equal(plan.groupCount, 1)
  assert.equal(plan.remove.length, 0)
  assert.equal(plan.googleCopies, 1)
})

test('local copies beat ICS copies when there is no Google event', () => {
  const events = [
    ev({ id: 'ics1', calendarId: 'ics-import', source: 'ics_import' }),
    ev({ id: 'l1', calendarId: 'local:local-default', source: 'local' }),
  ]
  const plan = planDuplicateCleanup(events)
  assert.deepEqual(plan.remove.map((e) => e.id), ['ics1'])
})

test('clean store reports no duplicates', () => {
  const plan = planDuplicateCleanup([ev({ id: 'a' }), ev({ id: 'b', start: '2026-04-01T09:00:00.000Z' })])
  assert.equal(plan.groupCount, 0)
  assert.equal(plan.remove.length, 0)
})

test('imported birthdays are found by tag or title, and only from ICS imports', () => {
  const events = [
    ev({ id: 'b1', source: 'ics_import', calendarId: 'ics-import', title: "Sofia's birthday", eventType: 'birthday' }),
    ev({ id: 'b2', source: 'ics_import', calendarId: 'ics-import', title: 'Anna Birthday' }),
    ev({ id: 'b3', source: 'ics_import', calendarId: 'ics-import', title: 'Geburtstag Tom' }),
    ev({ id: 'manual', source: 'local', calendarId: 'local:local-default', title: "Sofia's birthday" }),
    ev({ id: 'tagged-google', source: 'google', eventType: 'birthday', title: 'Ben' }),
  ]
  const ids = findImportedBirthdayEvents(events).map((e) => e.id)
  assert.deepEqual(ids, ['b1', 'b2', 'b3'])
})

test('ICS import skips events already stored and dedupes within the batch', () => {
  const existing = [ev({ id: 'g1' })]
  const incoming = [
    ev({ id: 'u1', calendarId: 'ics-import', source: 'ics_import' }),
    ev({ id: 'u2', calendarId: 'ics-import', source: 'ics_import', start: '2026-05-01T08:00:00.000Z', end: '2026-05-01T08:30:00.000Z' }),
    ev({ id: 'u3', calendarId: 'ics-import', source: 'ics_import', start: '2026-05-01T08:00:00.000Z', end: '2026-05-01T08:30:00.000Z' }),
  ]
  const out = filterIncomingIcsEvents(incoming, existing, { skipBirthdays: false })
  assert.equal(out.skippedDuplicates, 2)
  assert.deepEqual(out.accepted.map((e) => e.id), ['u2'])
})

test('re-importing the same ICS UID with a moved time is accepted so it updates in place', () => {
  const stored = [ev({ id: 'uid1', calendarId: 'ics-import', source: 'ics_import' })]
  const moved = ev({
    id: 'uid1',
    calendarId: 'ics-import',
    source: 'ics_import',
    start: '2026-03-02T12:00:00.000Z',
    end: '2026-03-02T12:30:00.000Z',
  })
  const out = filterIncomingIcsEvents([moved], stored, { skipBirthdays: false })
  assert.equal(out.skippedDuplicates, 0)
  assert.deepEqual(out.accepted.map((e) => e.id), ['uid1'])
  // Same UID, same content: accepted as an in-place no-op, not counted as a duplicate.
  const same = filterIncomingIcsEvents([stored[0]!], stored, { skipBirthdays: false })
  assert.equal(same.skippedDuplicates, 0)
})

test('ICS import skips tagged Google birthdays while birthdays are hidden', () => {
  const incoming = [
    ev({ id: 'bday', calendarId: 'ics-import', source: 'ics_import', eventType: 'birthday', title: 'Ben' }),
    ev({ id: 'manual', calendarId: 'ics-import', source: 'ics_import', title: "Sofia's Birthday" }),
  ]
  const hidden = filterIncomingIcsEvents(incoming, [], { skipBirthdays: true })
  assert.equal(hidden.skippedBirthdays, 1)
  assert.deepEqual(hidden.accepted.map((e) => e.id), ['manual'])
  const shown = filterIncomingIcsEvents(incoming, [], { skipBirthdays: false })
  assert.equal(shown.skippedBirthdays, 0)
  assert.equal(shown.accepted.length, 2)
})

test('tombstoneTargets tombstones each removed id once', () => {
  const removed = [ev({ id: 'a', source: 'ics_import', calendarId: 'ics' }), ev({ id: 'a', source: 'ics_import', calendarId: 'ics' })]
  assert.deepEqual(tombstoneTargets(removed, []), [{ calendarId: 'ics', id: 'a' }])
})

test('tombstoneTargets skips an id that a kept row still uses', () => {
  const removed = [ev({ id: 'shared', source: 'ics_import', calendarId: 'ics' })]
  const kept = [ev({ id: 'shared', source: 'google', calendarId: 'ics' })]
  assert.deepEqual(tombstoneTargets(removed, kept), [])
})

test('tombstoneTargets keeps distinct ids and calendars separate', () => {
  const removed = [ev({ id: 'x', calendarId: 'c1' }), ev({ id: 'x', calendarId: 'c2' })]
  const kept = [ev({ id: 'x', calendarId: 'c1' })]
  assert.deepEqual(tombstoneTargets(removed, kept), [{ calendarId: 'c2', id: 'x' }])
})
