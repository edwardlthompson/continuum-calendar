import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createUndoStack, type UndoEntry } from './undoStack.ts'

function entry(label: string, log: string[]): UndoEntry {
  return {
    label,
    undo: () => void log.push(`undo:${label}`),
    redo: () => void log.push(`redo:${label}`),
  }
}

describe('createUndoStack', () => {
  it('undo runs the newest entry, redo re-applies it, and flags track availability', async () => {
    const log: string[] = []
    const s = createUndoStack()
    assert.equal(s.canUndo, false)
    s.push(entry('a', log))
    s.push(entry('b', log))
    assert.equal((await s.undo())?.label, 'b')
    assert.equal(s.canRedo, true)
    assert.equal((await s.redo())?.label, 'b')
    assert.deepEqual(log, ['undo:b', 'redo:b'])
  })

  it('a new push clears the redo branch', async () => {
    const log: string[] = []
    const s = createUndoStack()
    s.push(entry('a', log))
    await s.undo()
    assert.equal(s.canRedo, true)
    s.push(entry('c', log))
    assert.equal(s.canRedo, false)
  })

  it('respects the limit by dropping the oldest entries', async () => {
    const log: string[] = []
    const s = createUndoStack(2)
    s.push(entry('a', log))
    s.push(entry('b', log))
    s.push(entry('c', log))
    await s.undo()
    await s.undo()
    assert.equal(await s.undo(), null)
    assert.deepEqual(log, ['undo:c', 'undo:b'])
  })

  it('returns null when there is nothing to undo or redo, and rejects a bad limit', async () => {
    const s = createUndoStack()
    assert.equal(await s.undo(), null)
    assert.equal(await s.redo(), null)
    assert.throws(() => createUndoStack(0), RangeError)
  })
})
