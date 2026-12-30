import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AgendaDaySection } from '@continuum/shared'
import { chunkDaysIntoWeeks, summarizeWeekCell, WEEK_CELL_MAX_EVENTS } from './printWeekChunks.ts'

function days(n: number): AgendaDaySection[] {
  return Array.from({ length: n }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, events: [], isEmpty: true }))
}

test('groups 14 days into two full weeks', () => {
  const weeks = chunkDaysIntoWeeks(days(14))
  assert.deepEqual(weeks.map((w) => w.length), [7, 7])
  assert.equal(weeks[1][0].date, '2026-12-08')
})

test('the last week may be short and nothing is dropped', () => {
  const weeks = chunkDaysIntoWeeks(days(10))
  assert.deepEqual(weeks.map((w) => w.length), [7, 3])
  assert.equal(weeks.flat().length, 10)
})

test('no days gives no weeks; bad week size is clamped to one day', () => {
  assert.deepEqual(chunkDaysIntoWeeks([]), [])
  assert.deepEqual(chunkDaysIntoWeeks(days(2), 0).map((w) => w.length), [1, 1])
})


test('summarizeWeekCell keeps every event when the day fits the cell', () => {
  assert.deepEqual(summarizeWeekCell(['a', 'b'], 3), { shown: ['a', 'b'], hiddenCount: 0 })
})

test('summarizeWeekCell collapses overflow into a hidden count', () => {
  const events = Array.from({ length: 11 }, (_, i) => i)
  const cell = summarizeWeekCell(events)
  assert.equal(cell.shown.length, WEEK_CELL_MAX_EVENTS)
  assert.equal(cell.hiddenCount, 11 - WEEK_CELL_MAX_EVENTS)
})

test('summarizeWeekCell handles an empty day and a zero cap', () => {
  assert.deepEqual(summarizeWeekCell([]), { shown: [], hiddenCount: 0 })
  assert.deepEqual(summarizeWeekCell(['x'], 0), { shown: [], hiddenCount: 1 })
})
