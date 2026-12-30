import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import { diffEventWrites, eventKey, eventOverlapsWindow, eventSpan, planHydrate, toStoredEvent } from './eventMirror.ts'

function ev(id: string, patch: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id,
    calendarId: 'local-default',
    title: id,
    start: '2026-12-29T10:00:00',
    end: '2026-12-29T11:00:00',
    source: 'local',
    ...patch,
  }
}

describe('eventKey', () => {
  it('namespaces by source and calendar, defaulting source to local', () => {
    assert.equal(eventKey(ev('a')), 'local:local-default:a')
    assert.equal(eventKey(ev('a', { source: 'google', calendarId: 'primary' })), 'google:primary:a')
  })
})

describe('eventSpan', () => {
  it('spans a whole local day for all-day events', () => {
    const span = eventSpan({ start: '2026-12-29', end: '2026-12-29', allDay: true })
    assert.equal(span.endMs! - span.startMs!, 24 * 3600 * 1000 - 1000)
  })

  it('returns null bounds for unparseable starts', () => {
    assert.deepEqual(eventSpan({ start: 'not a date', end: 'x' }), { startMs: null, endMs: null })
  })

  it('falls back to start as end when end is unparseable', () => {
    const span = eventSpan({ start: '2026-12-29T10:00:00', end: 'bad' })
    assert.equal(span.endMs, span.startMs)
  })
})

describe('eventOverlapsWindow', () => {
  const day = Date.parse('2026-12-29T00:00:00')
  it('matches events that overlap the window', () => {
    assert.equal(eventOverlapsWindow(ev('a', { start: '2026-12-28T23:00:00', end: '2026-12-29T01:00:00' }), day, day + 86400000), true)
  })

  it('excludes events that end exactly at the window start and events with no valid start', () => {
    assert.equal(eventOverlapsWindow(ev('a', { start: '2026-12-28T10:00:00', end: '2026-12-29T00:00:00' }), day, day + 86400000), false)
    assert.equal(eventOverlapsWindow(ev('a', { start: 'nope', end: 'nope' }), day, day + 86400000), false)
  })
})

describe('diffEventWrites', () => {
  it('writes only new or replaced objects and deletes removed keys', () => {
    const kept = ev('kept')
    const changed = ev('changed')
    const removed = ev('removed')
    const persisted = new Map([
      [eventKey(kept), kept],
      [eventKey(changed), changed],
      [eventKey(removed), removed],
    ])
    const replacement = { ...changed, title: 'renamed' }
    const added = ev('added')
    const diff = diffEventWrites(persisted, [kept, replacement, added])
    assert.deepEqual(diff.puts.map((p) => p.key).sort(), [eventKey(added), eventKey(replacement)].sort())
    assert.deepEqual(diff.deletes, [eventKey(removed)])
  })

  it('is empty when nothing changed by identity', () => {
    const a = ev('a')
    const diff = diffEventWrites(new Map([[eventKey(a), a]]), [a])
    assert.deepEqual(diff, { puts: [], deletes: [] })
  })
})

describe('toStoredEvent', () => {
  it('carries the span used for the date index', () => {
    const row = toStoredEvent(ev('a'))
    assert.equal(row.key, 'local:local-default:a')
    assert.equal(row.calendarId, 'local-default')
    assert.notEqual(row.startMs, null)
  })
})

describe('planHydrate', () => {
  it('prefers the store, migrates legacy data only when the store is empty', () => {
    assert.equal(planHydrate(3, 9), 'use-stored')
    assert.equal(planHydrate(0, 4), 'migrate-legacy')
    assert.equal(planHydrate(0, 0), 'empty')
  })
})
