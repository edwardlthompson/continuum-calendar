import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import type { EventRecord } from '@continuum/core'
import { eventFromRecord, eventsFromRecords, localSnapshot, mergeSyncedEvents } from './snapshot.ts'

const local = (id: string, extra: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id,
  calendarId: 'local-default',
  title: id,
  start: '2026-12-29T10:00:00',
  end: '2026-12-29T11:00:00',
  source: 'local',
  ...extra,
})

describe('localSnapshot', () => {
  it('includes only local events and strips id, source and editor-only fields', () => {
    const events = [
      local('a', { occurrenceStart: '2026-12-29' }),
      local('g', { source: 'google', calendarId: 'primary' }),
      { ...local('n'), source: undefined },
    ]
    const snap = localSnapshot(events)
    assert.deepEqual(snap.map((s) => s.id), ['a', 'n'])
    const payload = snap[0]!.payload as Record<string, unknown>
    assert.equal(payload.title, 'a')
    assert.equal('id' in payload, false)
    assert.equal('source' in payload, false)
    assert.equal('occurrenceStart' in payload, false)
  })
})

describe('eventsFromRecords', () => {
  it('drops tombstones and restores the event with local source', () => {
    const live: EventRecord = { id: 'a', rev: 1, deviceId: 'd', updatedAt: 't', payload: { title: 'A', start: 's', end: 'e', calendarId: 'work' } }
    const dead: EventRecord = { ...live, id: 'b', deleted: true, deletedAt: 't' }
    const out = eventsFromRecords([live, dead])
    assert.equal(out.length, 1)
    assert.deepEqual(out[0], { title: 'A', start: 's', end: 'e', calendarId: 'work', id: 'a', source: 'local' })
  })

  it('falls back to the default calendar when the payload has none', () => {
    const rec: EventRecord = { id: 'x', rev: 1, deviceId: 'd', updatedAt: 't', payload: { title: 'X', start: 's', end: 'e' } }
    assert.equal(eventFromRecord(rec).calendarId, 'local-default')
  })
})

describe('mergeSyncedEvents', () => {
  it('replaces the local set and keeps Google events', () => {
    const google = local('g', { source: 'google', calendarId: 'primary' })
    const merged = mergeSyncedEvents([local('old'), google], [local('new')])
    assert.deepEqual(merged.map((e) => e.id).sort(), ['g', 'new'])
  })
})
