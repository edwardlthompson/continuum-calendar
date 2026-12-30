import type { CalendarEvent } from '@continuum/shared'
import { loadEvents, saveEvents } from '../data/localStore'
import { tombstoneTargets } from './duplicateEvents'
import { eventRowKey } from './duplicateSelection'
import { restoreRows } from './duplicateRestore'
import { clearLocalEventTombstone, noteLocalEventsChanged, recordLocalEventTombstone } from './localEventsSync'

/**
 * Remove the given rows from the local store and record peer tombstones so other devices drop
 * them too. Only pass non-Google rows: Google events are never deleted from here.
 */
export function removeEventsLocally(toRemove: CalendarEvent[]): CalendarEvent[] {
  if (!toRemove.length) return loadEvents()
  const doomed = new Set(toRemove.map(eventRowKey))
  const next = loadEvents().filter((e) => !doomed.has(eventRowKey(e)))
  saveEvents(next)
  for (const t of tombstoneTargets(toRemove, next)) {
    recordLocalEventTombstone(t.calendarId, t.id)
  }
  noteLocalEventsChanged()
  return next
}

/**
 * Undo of {@link removeEventsLocally}: put the rows back and drop their peer tombstones so other
 * devices keep them. Returns the restored store.
 */
export function restoreEventsLocally(rows: CalendarEvent[]): CalendarEvent[] {
  if (!rows.length) return loadEvents()
  const next = restoreRows(loadEvents(), rows)
  saveEvents(next)
  for (const row of rows) clearLocalEventTombstone(row.calendarId, row.id)
  noteLocalEventsChanged()
  return next
}
