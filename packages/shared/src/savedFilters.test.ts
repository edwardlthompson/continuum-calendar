import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  addSavedFilter,
  MAX_SAVED_FILTER_QUERY,
  MAX_SAVED_FILTERS,
  parseSavedFilters,
  removeSavedFilter,
  savedFilterId,
  serializeSavedFilters,
} from './savedFilters.ts'

const NOW = '2026-12-29T10:00:00.000Z'

describe('savedFilters', () => {
  it('adds a trimmed query to the front and ignores blanks and case-insensitive duplicates', () => {
    let list = addSavedFilter([], '  #Health ', NOW)
    assert.equal(list[0]!.query, '#Health')
    assert.equal(list[0]!.id, '#health')
    assert.equal(addSavedFilter(list, '   ', NOW), list)
    assert.equal(addSavedFilter(list, '#HEALTH', NOW), list)
    list = addSavedFilter(list, 'dentist', NOW)
    assert.deepEqual(list.map(f => f.query), ['dentist', '#Health'])
  })

  it('caps the list and drops the oldest view when full', () => {
    let list: ReturnType<typeof addSavedFilter> = []
    for (let i = 0; i < MAX_SAVED_FILTERS + 3; i++) list = addSavedFilter(list, `q${i}`, NOW)
    assert.equal(list.length, MAX_SAVED_FILTERS)
    assert.equal(list[0]!.query, `q${MAX_SAVED_FILTERS + 2}`)
    assert.ok(!list.some(f => f.query === 'q0'))
  })

  it('removes by id and tolerates unknown ids', () => {
    const list = addSavedFilter(addSavedFilter([], 'work', NOW), 'Family', NOW)
    assert.deepEqual(removeSavedFilter(list, savedFilterId('FAMILY')).map(f => f.query), ['work'])
    assert.equal(removeSavedFilter(list, 'nope').length, 2)
  })

  it('round-trips through storage and drops malformed, duplicate and over-long entries', () => {
    const list = addSavedFilter(addSavedFilter([], 'work', NOW), 'home', NOW)
    assert.deepEqual(parseSavedFilters(serializeSavedFilters(list)), list)
    const raw = JSON.stringify([
      null,
      'str',
      { query: '' },
      { query: 'Work', createdAt: NOW },
      { query: 'work' },
      { query: 'x'.repeat(MAX_SAVED_FILTER_QUERY + 50) },
      { query: 'bad date', createdAt: 'not a date' },
    ])
    const parsed = parseSavedFilters(raw)
    assert.deepEqual(parsed.map(f => f.id), ['work', 'x'.repeat(MAX_SAVED_FILTER_QUERY), 'bad date'])
    assert.equal(parsed[2]!.createdAt, new Date(0).toISOString())
  })

  it('returns an empty list for missing, invalid or non-array storage', () => {
    assert.deepEqual(parseSavedFilters(null), [])
    assert.deepEqual(parseSavedFilters('{oops'), [])
    assert.deepEqual(parseSavedFilters('{"query":"a"}'), [])
  })
})
