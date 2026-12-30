import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AgendaDaySection, CalendarEvent } from '@continuum/shared'
import { paginateAgendaSections } from './printAgendaPages.ts'

function ev(id: string): CalendarEvent {
  return { id, title: id, start: '2026-12-29T09:00:00', calendarId: 'c' } as unknown as CalendarEvent
}

function day(date: string, count: number): AgendaDaySection {
  const events = Array.from({ length: count }, (_, i) => ev(`${date}-${i}`))
  return { date, events, isEmpty: count === 0 }
}

/** Rows a page occupies: header per row (continued rows too) plus 1 for an empty day's open row. */
function pageCost(page: ReturnType<typeof paginateAgendaSections>[number]): number {
  return page.reduce((sum, row) => sum + 1 + (row.isEmpty ? 1 : row.events.length), 0)
}

test('keeps whole days on one page when they fit', () => {
  const pages = paginateAgendaSections([day('2026-12-29', 2), day('2026-12-30', 2)], 10)
  assert.equal(pages.length, 1)
  assert.deepEqual(
    pages[0].map((r) => [r.date, r.events.length, r.continued]),
    [
      ['2026-12-29', 2, false],
      ['2026-12-30', 2, false],
    ],
  )
})

test('moves a day to a fresh page instead of splitting it when it fits there', () => {
  // 2-event day costs 3; a 4-event day costs 5. Budget 6 → 3+5 > 6, and 5 <= 6, so it moves.
  const pages = paginateAgendaSections([day('2026-12-29', 2), day('2026-12-30', 4)], 6)
  assert.equal(pages.length, 2)
  assert.equal(pages[1][0].date, '2026-12-30')
  assert.equal(pages[1][0].continued, false)
  assert.equal(pages[1][0].events.length, 4)
})

test('splits an oversized day across pages and repeats the header as continued', () => {
  const pages = paginateAgendaSections([day('2026-12-29', 9)], 5)
  const rows = pages.flat()
  assert.ok(pages.length > 1)
  assert.equal(rows[0].continued, false)
  for (const row of rows.slice(1)) {
    assert.equal(row.continued, true)
    assert.equal(row.date, '2026-12-29')
    assert.ok(row.events.length >= 1, 'a continued header is never orphaned')
  }
  const total = rows.reduce((s, r) => s + r.events.length, 0)
  assert.equal(total, 9)
})

test('no page exceeds the row budget', () => {
  const sections = [day('d1', 3), day('d2', 0), day('d3', 7), day('d4', 1), day('d5', 12)]
  const budget = 8
  const pages = paginateAgendaSections(sections, budget)
  for (const page of pages) assert.ok(pageCost(page) <= budget, `page cost ${pageCost(page)} > ${budget}`)
  const events = pages.flat().reduce((s, r) => s + r.events.length, 0)
  assert.equal(events, 3 + 7 + 1 + 12)
})

test('empty days print as a single open row and keep their date', () => {
  const pages = paginateAgendaSections([day('2026-12-29', 0)], 10)
  assert.equal(pages.length, 1)
  assert.deepEqual(pages[0], [{ date: '2026-12-29', events: [], isEmpty: true, continued: false }])
})

test('clamps tiny budgets to the minimum and never loses events', () => {
  const pages = paginateAgendaSections([day('d1', 4)], 0)
  const events = pages.flat().reduce((s, r) => s + r.events.length, 0)
  assert.equal(events, 4)
  for (const page of pages) assert.ok(pageCost(page) <= 3)
})

test('no sections yields no pages', () => {
  assert.deepEqual(paginateAgendaSections([], 20), [])
})
