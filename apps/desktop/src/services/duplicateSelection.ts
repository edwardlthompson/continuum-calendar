import type { CalendarEvent } from '@continuum/shared'

const SOURCE_LABELS: Record<string, string> = {
  google: 'Google',
  caldav: 'CalDAV',
  local: 'Local',
  holidays: 'Holidays',
  ics_import: 'ICS import',
}

/** Unique identity key for one stored event row, shared by selection UI and local cleanup. */
export function eventRowKey(e: CalendarEvent): string {
  return `${e.source ?? 'local'}:${e.calendarId}:${e.id}`
}

/** Human-readable source label for a duplicate/birthday review row. */
export function formatSourceLabel(source: CalendarEvent['source']): string {
  return SOURCE_LABELS[source ?? 'local'] ?? String(source ?? 'Local')
}

/** Sources whose copies are owned by a server or feed and can reappear on the next sync. */
const SERVER_OWNED_SOURCES: ReadonlySet<string> = new Set(['caldav', 'holidays'])

/** Warning text for rows whose deletion is only local until the server copy is removed. Null otherwise. */
export function serverCopyWarning(source: CalendarEvent['source']): string | null {
  if (!source || !SERVER_OWNED_SOURCES.has(source)) return null
  return `${formatSourceLabel(source)} copy: may reappear on next sync`
}

/** Short human-readable date/time summary for a review row (ISO date + local-ish HH:MM when timed). */
export function formatEventRowWhen(e: CalendarEvent): string {
  const date = (e.start ?? '').slice(0, 10)
  if (!date) return ''
  if (e.allDay) return `${date} · all day`
  const tIndex = e.start.indexOf('T')
  const time = tIndex >= 0 ? e.start.slice(tIndex + 1, tIndex + 6) : ''
  return time ? `${date} ${time}` : date
}

/** Deterministic order for review lists: chronological by start, then title, then key. */
export function sortCleanupRows(rows: readonly CalendarEvent[]): CalendarEvent[] {
  return [...rows].sort((a, b) => {
    const startCmp = (a.start ?? '').localeCompare(b.start ?? '')
    if (startCmp !== 0) return startCmp
    const titleCmp = (a.title ?? '').localeCompare(b.title ?? '', undefined, { sensitivity: 'base' })
    if (titleCmp !== 0) return titleCmp
    return eventRowKey(a).localeCompare(eventRowKey(b))
  })
}

/** Always start with nothing selected so the user explicitly chooses what gets deleted. */
export function initialSelection(): Set<string> {
  return new Set()
}

export function toggleSelection(selected: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(selected)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  return next
}

export function selectAllRows(rows: readonly CalendarEvent[]): Set<string> {
  return new Set(rows.map(eventRowKey))
}

export function clearSelection(): Set<string> {
  return new Set()
}

/** Return only the rows currently selected by the user (ignores stale keys). */
export function selectedRows(
  rows: readonly CalendarEvent[],
  selected: ReadonlySet<string>,
): CalendarEvent[] {
  if (selected.size === 0) return []
  return rows.filter((e) => selected.has(eventRowKey(e)))
}

export interface SelectionSummary {
  selectedCount: number
  totalCount: number
  allSelected: boolean
  someSelected: boolean
}

export function selectionState(
  rows: readonly CalendarEvent[],
  selected: ReadonlySet<string>,
): SelectionSummary {
  const totalCount = rows.length
  const selectedCount = rows.reduce((n, e) => (selected.has(eventRowKey(e)) ? n + 1 : n), 0)
  return {
    selectedCount,
    totalCount,
    allSelected: totalCount > 0 && selectedCount === totalCount,
    someSelected: selectedCount > 0,
  }
}
