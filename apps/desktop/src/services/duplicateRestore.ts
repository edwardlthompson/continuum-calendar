import type { CalendarEvent } from '@continuum/shared'
import { eventRowKey } from './duplicateSelection.ts'

/**
 * Put removed rows back into the store snapshot. Rows are matched by the same identity key the
 * cleanup used, so a restored row replaces any copy that is still present and never doubles up.
 * Pure: no storage access, so it runs under node --test.
 */
export function restoreRows(current: readonly CalendarEvent[], rows: readonly CalendarEvent[]): CalendarEvent[] {
  const byKey = new Map(current.map((e) => [eventRowKey(e), e] as const))
  for (const row of rows) byKey.set(eventRowKey(row), row)
  return [...byKey.values()]
}
