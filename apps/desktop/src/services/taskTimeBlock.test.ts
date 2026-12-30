import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ALL_DAY_BLOCK_HOUR, TASK_BLOCK_MINUTES, taskBlockRange } from './taskTimeBlock.ts'

describe('taskBlockRange', () => {
  it('keeps a timed drop where it landed and blocks 30 minutes by default', () => {
    const dropped = new Date(2026, 11, 29, 14, 15)
    const { start, end } = taskBlockRange(dropped, false)
    assert.equal(start.getTime(), dropped.getTime())
    assert.equal(end.getTime() - start.getTime(), TASK_BLOCK_MINUTES * 60_000)
  })

  it('moves an all-day drop to the default morning hour on the same day', () => {
    const { start } = taskBlockRange(new Date(2026, 11, 29, 0, 0), true)
    assert.equal(start.getFullYear(), 2026)
    assert.equal(start.getMonth(), 11)
    assert.equal(start.getDate(), 29)
    assert.equal(start.getHours(), ALL_DAY_BLOCK_HOUR)
    assert.equal(start.getMinutes(), 0)
  })

  it('does not mutate the dropped date', () => {
    const dropped = new Date(2026, 11, 29, 6, 0)
    taskBlockRange(dropped, true)
    assert.equal(dropped.getHours(), 6)
  })

  it('honours a custom block length', () => {
    const { start, end } = taskBlockRange(new Date(2026, 0, 1, 8, 0), false, 90)
    assert.equal((end.getTime() - start.getTime()) / 60_000, 90)
  })
})
