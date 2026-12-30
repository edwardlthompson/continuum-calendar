import type { CalendarEvent } from '@continuum/shared'
import type { UndoEntry } from '../services/undoStack'

export type GridEditKind = 'move' | 'resize'

/** Same start instant with a changed end is a resize; any other timed change is a move. */
export function gridEditKind(before: CalendarEvent, after: CalendarEvent): GridEditKind {
  return Date.parse(before.start) === Date.parse(after.start) ? 'resize' : 'move'
}

/**
 * Undo entry for a single grid drag-move or edge-resize. Both go through the same save path, so
 * undo saves `before` and redo saves `after`. The caller gates out recurring series edits.
 */
export function gridMoveUndoEntry(
  before: CalendarEvent,
  after: CalendarEvent,
  save: (event: CalendarEvent) => Promise<unknown> | unknown,
): UndoEntry {
  const kind = gridEditKind(before, after)
  return {
    label: `${kind} "${before.title || 'event'}"`,
    undo: async () => {
      await save(before)
    },
    redo: async () => {
      await save(after)
    },
  }
}
