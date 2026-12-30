import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MAX_EVENT_TEMPLATES,
  addEventTemplate,
  applyTemplate,
  parseTemplates,
  removeEventTemplate,
  serializeTemplates,
  templateFromDraft,
  type EventTemplate,
} from './eventTemplates.ts'

const standup: EventTemplate = { id: 't1', name: 'Standup', title: 'Standup', durationMinutes: 15, location: 'Room 2', tags: ['team'] }

test('applyTemplate places title, place, tags and the duration on the chosen day', () => {
  const d = applyTemplate(standup, '2026-03-05', '09:30')
  assert.deepEqual(d, { title: 'Standup', start: '2026-03-05T09:30', end: '2026-03-05T09:45', location: 'Room 2', tags: ['team'] })
})

test('a template that runs past midnight rolls the end onto the next day', () => {
  const late = applyTemplate({ ...standup, durationMinutes: 120 }, '2026-12-31', '23:00')
  assert.equal(late.start, '2026-12-31T23:00')
  assert.equal(late.end, '2027-01-01T01:00')
})

test('parseTemplates keeps valid entries, clamps durations and ignores junk', () => {
  const raw = JSON.stringify([
    { id: 'a', name: 'A', title: 'A', durationMinutes: 99999, tags: ['x', 3] },
    { id: 'b', name: 'B' },
    'nope',
  ])
  const list = parseTemplates(raw)
  assert.equal(list.length, 1)
  assert.equal(list[0]!.durationMinutes, 1440)
  assert.deepEqual(list[0]!.tags, ['x'])
  assert.deepEqual(parseTemplates('not json'), [])
  assert.deepEqual(parseTemplates(null), [])
})

test('a timed draft becomes a stamp with its duration, location and tags', () => {
  const t = templateFromDraft({
    title: ' Dentist ',
    start: '2026-12-29T09:00',
    end: '2026-12-29T10:30',
    location: 'Clinic',
    tags: ['health'],
  })
  assert.deepEqual(t, { name: 'Dentist', title: 'Dentist', durationMinutes: 90, location: 'Clinic', tags: ['health'] })
})

test('all-day, reversed, or untitled drafts do not become stamps', () => {
  assert.equal(templateFromDraft({ title: 'Trip', start: '2026-12-29', end: '2026-12-30' }), null)
  assert.equal(templateFromDraft({ title: 'Back', start: '2026-12-29T10:00', end: '2026-12-29T09:00' }), null)
  assert.equal(templateFromDraft({ title: '  ', start: '2026-12-29T09:00', end: '2026-12-29T10:00' }), null)
})

test('adding a stamp replaces the same name, caps the list, and round-trips through storage', () => {
  let list = addEventTemplate([], { name: 'Focus', title: 'Focus', durationMinutes: 60 }, 'a')
  list = addEventTemplate(list, { name: 'focus', title: 'Focus 2h', durationMinutes: 120 }, 'b')
  assert.equal(list.length, 1)
  assert.equal(list[0]?.title, 'Focus 2h')
  for (let i = 0; i < MAX_EVENT_TEMPLATES + 5; i++) {
    list = addEventTemplate(list, { name: `S${i}`, title: `S${i}`, durationMinutes: 30 }, `id${i}`)
  }
  assert.equal(list.length, MAX_EVENT_TEMPLATES)
  assert.deepEqual(parseTemplates(serializeTemplates(list)), list)
  assert.equal(removeEventTemplate(list, list[0]!.id).length, MAX_EVENT_TEMPLATES - 1)
})
