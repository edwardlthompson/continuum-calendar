import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import {
  serverCopyWarning,
  clearSelection,
  eventRowKey,
  formatEventRowWhen,
  formatSourceLabel,
  initialSelection,
  selectAllRows,
  selectedRows,
  selectionState,
  sortCleanupRows,
  toggleSelection,
} from './duplicateSelection.ts'

function ev(partial: Partial<CalendarEvent> & Pick<CalendarEvent, 'id'>): CalendarEvent {
  return {
    calendarId: 'ics-import',
    title: 'Standup',
    start: '2026-03-02T10:00:00.000Z',
    end: '2026-03-02T10:30:00.000Z',
    allDay: false,
    source: 'ics_import',
    ...partial,
  } as CalendarEvent
}

test('initialSelection starts empty so nothing is deleted blindly', () => {
  const rows = [ev({ id: 'a' }), ev({ id: 'b' })]
  const sel = initialSelection()
  assert.equal(sel.size, 0)
  assert.deepEqual(selectedRows(rows, sel), [])
  assert.deepEqual(selectionState(rows, sel), {
    selectedCount: 0,
    totalCount: 2,
    allSelected: false,
    someSelected: false,
  })
})

test('toggleSelection adds and removes individual rows without mutating input', () => {
  const a = ev({ id: 'a' })
  const b = ev({ id: 'b' })
  const keyA = eventRowKey(a)
  const empty = initialSelection()

  const one = toggleSelection(empty, keyA)
  assert.equal(empty.size, 0)
  assert.deepEqual(selectedRows([a, b], one).map((e) => e.id), ['a'])
  assert.deepEqual(selectionState([a, b], one), {
    selectedCount: 1,
    totalCount: 2,
    allSelected: false,
    someSelected: true,
  })

  const backToNone = toggleSelection(one, keyA)
  assert.equal(backToNone.size, 0)
  assert.deepEqual(selectedRows([a, b], backToNone), [])
})

test('selectAllRows selects every row and clearSelection unselects all', () => {
  const rows = [ev({ id: 'a' }), ev({ id: 'b', source: 'local', calendarId: 'local:default' })]
  const all = selectAllRows(rows)
  assert.deepEqual(selectedRows(rows, all).map((e) => e.id), ['a', 'b'])
  assert.deepEqual(selectionState(rows, all), {
    selectedCount: 2,
    totalCount: 2,
    allSelected: true,
    someSelected: true,
  })

  const cleared = clearSelection()
  assert.deepEqual(selectedRows(rows, cleared), [])
  assert.equal(selectionState(rows, cleared).allSelected, false)
})

test('selectedRows and selectionState ignore stale keys not present in current rows', () => {
  const rows = [ev({ id: 'a' })]
  const withStale = new Set([eventRowKey(rows[0]!), 'ics_import:ics-import:deleted'])
  assert.deepEqual(selectedRows(rows, withStale).map((e) => e.id), ['a'])
  assert.deepEqual(selectionState(rows, withStale), {
    selectedCount: 1,
    totalCount: 1,
    allSelected: true,
    someSelected: true,
  })
})

test('sortCleanupRows orders by start date, then title, then key', () => {
  const rows = [
    ev({ id: '3', title: 'Zulu', start: '2026-03-02T10:00:00.000Z' }),
    ev({ id: '1', title: 'Beta', start: '2026-03-01T09:00:00.000Z' }),
    ev({ id: '2', title: 'Alpha', start: '2026-03-02T10:00:00.000Z' }),
  ]
  assert.deepEqual(sortCleanupRows(rows).map((e) => e.id), ['1', '2', '3'])
})

test('formatEventRowWhen and formatSourceLabel produce clear labels', () => {
  assert.equal(formatEventRowWhen(ev({ id: 't', start: '2026-03-02T14:30:00.000Z', allDay: false })), '2026-03-02 14:30')
  assert.equal(formatEventRowWhen(ev({ id: 'd', start: '2026-03-02', allDay: true })), '2026-03-02 · all day')
  assert.equal(formatSourceLabel('ics_import'), 'ICS import')
  assert.equal(formatSourceLabel('local'), 'Local')
  assert.equal(formatSourceLabel('caldav'), 'CalDAV')
  assert.equal(formatSourceLabel('google'), 'Google')
})

test('serverCopyWarning flags CalDAV and holiday rows only', () => {
  assert.match(serverCopyWarning('caldav') ?? '', /CalDAV copy: may reappear on next sync/)
  assert.match(serverCopyWarning('holidays') ?? '', /reappear/)
  assert.equal(serverCopyWarning('local'), null)
  assert.equal(serverCopyWarning('google'), null)
  assert.equal(serverCopyWarning(undefined), null)
})
