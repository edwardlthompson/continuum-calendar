import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  computeAgendaVirtualRange,
  estimateSectionHeight,
  resolveSectionHeights,
  sectionIndexForDate,
  sectionOffset,
} from './agendaVirtual.ts'

const uniform = (n: number, h: number) => Array.from({ length: n }, () => h)

test('estimate grows with row count and never drops below one row', () => {
  assert.equal(estimateSectionHeight(0, 44), estimateSectionHeight(1, 44))
  assert.ok(estimateSectionHeight(5, 44) > estimateSectionHeight(2, 44))
})

test('section offsets are prefix sums and clamp past the end', () => {
  const h = [100, 200, 300]
  assert.equal(sectionOffset(h, 0), 0)
  assert.equal(sectionOffset(h, 2), 300)
  assert.equal(sectionOffset(h, 99), 600)
})

test('mounts only sections near the viewport on a long list', () => {
  const heights = uniform(1000, 100) // 100k px total
  const r = computeAgendaVirtualRange(heights, 50_000, 800, 0)
  assert.equal(r.start, 500)
  assert.ok(r.end - r.start <= 10, `rendered ${r.end - r.start} sections`)
  assert.equal(r.topPad, 50_000)
  assert.equal(r.bottomPad, 100_000 - r.end * 100)
})

test('spacers plus rendered slice always sum to the full list height', () => {
  const heights = [120, 44, 300, 28, 90, 500, 60, 12, 220]
  const total = heights.reduce((a, b) => a + b, 0)
  for (const scroll of [0, 150, 480, 900, 1500, 99_999]) {
    const r = computeAgendaVirtualRange(heights, scroll, 400, 50)
    const rendered = sectionOffset(heights, r.end) - sectionOffset(heights, r.start)
    assert.equal(r.topPad + rendered + r.bottomPad, total, `scroll ${scroll}`)
  }
})

test('overscan keeps neighbouring sections mounted', () => {
  const heights = uniform(100, 100)
  const tight = computeAgendaVirtualRange(heights, 5000, 400, 0)
  const loose = computeAgendaVirtualRange(heights, 5000, 400, 600)
  assert.ok(loose.start < tight.start)
  assert.ok(loose.end > tight.end)
})

test('top of list renders from index zero with no top spacer', () => {
  const r = computeAgendaVirtualRange(uniform(50, 100), 0, 300, 0)
  assert.equal(r.start, 0)
  assert.equal(r.topPad, 0)
  assert.ok(r.end >= 3)
})

test('empty list yields an empty range', () => {
  assert.deepEqual(computeAgendaVirtualRange([], 0, 800), { start: 0, end: 0, topPad: 0, bottomPad: 0 })
})

test('scrolled past the end still renders the last section', () => {
  const heights = uniform(10, 100)
  const r = computeAgendaVirtualRange(heights, 99_999, 400, 0)
  assert.equal(r.end, 10)
  assert.equal(r.start, 9)
})

test('sectionIndexForDate finds a day or reports absence', () => {
  const dates = ['2026-12-28', '2026-12-29', '2026-12-30']
  assert.equal(sectionIndexForDate(dates, '2026-12-30'), 2)
  assert.equal(sectionIndexForDate(dates, '2027-01-01'), -1)
})

test('resolveSectionHeights prefers measured heights and falls back to estimates', () => {
  const dates = ['2026-12-28', '2026-12-29', '2026-12-30']
  const resolved = resolveSectionHeights(dates, [1, 3, 2], 44, { '2026-12-29': 210 })
  assert.equal(resolved[0], estimateSectionHeight(1, 44))
  assert.equal(resolved[1], 222) // 210 measured + 12 gap
  assert.equal(resolved[2], estimateSectionHeight(2, 44))
})
