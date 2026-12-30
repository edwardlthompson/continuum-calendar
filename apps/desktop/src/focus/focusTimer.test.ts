import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  advanceElapsed,
  blockDurationMs,
  focusPhaseAt,
  focusTransitionLabel,
  formatFocusRemaining,
  planFocusSegments,
} from './focusTimer.ts'

const MIN = 60_000

test('60 minute block plans work, break, work, break, work with 25/5 defaults', () => {
  const plan = planFocusSegments(60 * MIN)
  assert.deepEqual(
    plan.map((s) => [s.kind, s.startMs / MIN, s.endMs / MIN]),
    [
      ['work', 0, 25],
      ['break', 25, 30],
      ['work', 30, 55],
      ['break', 55, 60],
    ],
  )
})

test('last segment is clipped to the block end', () => {
  const plan = planFocusSegments(27 * MIN)
  assert.equal(plan.at(-1)?.kind, 'break')
  assert.equal(plan.at(-1)?.endMs, 27 * MIN)
})

test('short block is a single work segment', () => {
  assert.deepEqual(planFocusSegments(10 * MIN), [{ kind: 'work', startMs: 0, endMs: 10 * MIN }])
})

test('zero-length break runs work straight on', () => {
  const plan = planFocusSegments(50 * MIN, { workMinutes: 25, breakMinutes: 0 })
  assert.equal(plan.length, 2)
  assert.ok(plan.every((s) => s.kind === 'work'))
  assert.equal(plan.at(-1)?.endMs, 50 * MIN)
})

test('non-positive block yields an empty plan', () => {
  assert.deepEqual(planFocusSegments(0), [])
  assert.deepEqual(planFocusSegments(-5 * MIN), [])
})

test('phase at elapsed time reports kind, index and remaining', () => {
  const plan = planFocusSegments(60 * MIN)
  const mid = focusPhaseAt(plan, 10 * MIN)
  assert.deepEqual(mid, { index: 0, kind: 'work', remainingMs: 15 * MIN, done: false })
  const brk = focusPhaseAt(plan, 26 * MIN)
  assert.equal(brk.kind, 'break')
  assert.equal(brk.index, 1)
  assert.equal(brk.remainingMs, 4 * MIN)
})

test('phase boundary belongs to the next segment', () => {
  const plan = planFocusSegments(60 * MIN)
  assert.equal(focusPhaseAt(plan, 25 * MIN).kind, 'break')
})

test('phase is done at and after the block end, and for negative input clamps to start', () => {
  const plan = planFocusSegments(30 * MIN)
  assert.deepEqual(focusPhaseAt(plan, 30 * MIN), { index: -1, kind: null, remainingMs: 0, done: true })
  assert.equal(focusPhaseAt(plan, 999 * MIN).done, true)
  assert.equal(focusPhaseAt(plan, -MIN).index, 0)
  assert.equal(focusPhaseAt([], 0).done, true)
})

test('advanceElapsed adds only while running', () => {
  assert.equal(advanceElapsed(0, 1000, 4000, true), 3000)
  assert.equal(advanceElapsed(0, 1000, 4000, false), 0)
})

test('advanceElapsed caps a long gap (suspend) and ignores backwards clocks', () => {
  assert.equal(advanceElapsed(0, 0, 60 * MIN, true), 5 * MIN)
  assert.equal(advanceElapsed(100, 5000, 1000, true), 100)
})

test('formatFocusRemaining rounds up to whole seconds', () => {
  assert.equal(formatFocusRemaining(25 * MIN), '25:00')
  assert.equal(formatFocusRemaining(1500), '00:02')
  assert.equal(formatFocusRemaining(-10), '00:00')
})

test('blockDurationMs reads ISO ranges and rejects all-day or invalid input', () => {
  assert.equal(blockDurationMs('2026-12-29T09:00:00Z', '2026-12-29T10:30:00Z'), 90 * MIN)
  assert.equal(blockDurationMs('2026-12-29T09:00:00Z', '2026-12-29T10:30:00Z', true), 0)
  assert.equal(blockDurationMs('nope', '2026-12-29T10:30:00Z'), 0)
  assert.equal(blockDurationMs('2026-12-29T11:00:00Z', '2026-12-29T10:00:00Z'), 0)
})


test('focusTransitionLabel announces the end of work and the end of a break', () => {
  const plan = planFocusSegments(60 * 60_000) // 25 work, 5 break, 25 work, 5 break
  const workEnd = 25 * 60_000
  const breakEnd = 30 * 60_000
  const inWork = focusPhaseAt(plan, workEnd - 1)
  const inBreak = focusPhaseAt(plan, workEnd + 1)
  assert.equal(focusTransitionLabel(inWork, inBreak), 'Time for a break')
  assert.equal(focusTransitionLabel(inBreak, focusPhaseAt(plan, breakEnd + 1)), 'Break is over, back to focus')
})

test('focusTransitionLabel is silent inside a segment and announces the finish', () => {
  const plan = planFocusSegments(10 * 60_000)
  const a = focusPhaseAt(plan, 1000)
  assert.equal(focusTransitionLabel(a, focusPhaseAt(plan, 5000)), null)
  assert.equal(focusTransitionLabel(a, focusPhaseAt(plan, 10 * 60_000)), 'Focus block finished')
})
