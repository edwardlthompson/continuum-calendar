import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from './events.ts'
import { collectTags, eventMatchesQuery } from './eventFilter.ts'

const ev = (id: string, extra: Partial<CalendarEvent> = {}): CalendarEvent =>
  ({ id, title: id, calendarId: 'c', start: '2026-03-01T09:00:00Z', end: '2026-03-01T10:00:00Z', ...extra }) as CalendarEvent

test('free text matches title, location, description and tags', () => {
  const e = ev('Dentist', { location: 'Clinic', description: 'bring x-rays', tags: ['health'] })
  assert.equal(eventMatchesQuery(e, 'dent'), true)
  assert.equal(eventMatchesQuery(e, 'clinic'), true)
  assert.equal(eventMatchesQuery(e, 'x-rays'), true)
  assert.equal(eventMatchesQuery(e, 'heal'), true)
  assert.equal(eventMatchesQuery(e, 'gym'), false)
  assert.equal(eventMatchesQuery(e, '   '), true)
})

test('a # query matches exact tags only', () => {
  const e = ev('Run', { tags: ['health'] })
  assert.equal(eventMatchesQuery(e, '#health'), true)
  assert.equal(eventMatchesQuery(e, '#heal'), false)
  assert.equal(eventMatchesQuery(ev('Plain'), '#health'), false)
  assert.equal(eventMatchesQuery(e, '#'), false)
})

test('collectTags counts each event once per tag and sorts by use', () => {
  const tags = collectTags([
    ev('a', { tags: ['Work', 'work', 'health'] }),
    ev('b', { tags: ['work'] }),
    ev('c', { tags: ['admin'] }),
  ])
  assert.deepEqual(tags, [
    { tag: 'work', count: 2 },
    { tag: 'admin', count: 1 },
    { tag: 'health', count: 1 },
  ])
})
