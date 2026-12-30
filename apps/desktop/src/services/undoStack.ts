// Bounded undo/redo stack for user edits. Each entry carries its own inverse, so the stack stays
// independent of the store it edits (no imports: runs under node --test).

export interface UndoEntry {
  label: string
  undo: () => Promise<void> | void
  redo: () => Promise<void> | void
}

export interface UndoStack {
  push(entry: UndoEntry): void
  /** Runs the newest undo and moves it to redo. Returns the entry, or null when empty. */
  undo(): Promise<UndoEntry | null>
  /** Re-applies the most recently undone entry. Returns the entry, or null when empty. */
  redo(): Promise<UndoEntry | null>
  readonly canUndo: boolean
  readonly canRedo: boolean
}

export function createUndoStack(limit = 50): UndoStack {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer')
  let done: UndoEntry[] = []
  let undone: UndoEntry[] = []
  return {
    push(entry) {
      done = [...done, entry].slice(-limit)
      undone = []
    },
    async undo() {
      const entry = done[done.length - 1]
      if (!entry) return null
      done = done.slice(0, -1)
      await entry.undo()
      undone = [...undone, entry]
      return entry
    },
    async redo() {
      const entry = undone[undone.length - 1]
      if (!entry) return null
      undone = undone.slice(0, -1)
      await entry.redo()
      done = [...done, entry]
      return entry
    },
    get canUndo() {
      return done.length > 0
    },
    get canRedo() {
      return undone.length > 0
    },
  }
}
