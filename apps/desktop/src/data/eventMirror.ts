// Pure helpers for the desktop event store: record keys, time spans, write diffs and the
// hydrate plan. No browser APIs, so this runs under `node --test`.
import type { CalendarEvent } from '@continuum/shared'

/** One row in the IndexedDB `events` store. `startMs` is indexed for date-range reads. */
export interface StoredEvent {
  key: string
  calendarId: string
  /** Null when the start/end cannot be parsed; such rows are kept but never match a range. */
  startMs: number | null
  endMs: number | null
  event: CalendarEvent
}

export function eventKey(e: Pick<CalendarEvent, 'id' | 'calendarId' | 'source'>): string {
  return `${e.source ?? 'local'}:${e.calendarId}:${e.id}`
}

/** Start/end in epoch ms. All-day events span the whole local day. */
export function eventSpan(e: Pick<CalendarEvent, 'start' | 'end' | 'allDay'>): { startMs: number | null; endMs: number | null } {
  const startRaw = e.allDay ? `${e.start.slice(0, 10)}T00:00:00` : e.start
  const endRaw = e.allDay ? `${e.end.slice(0, 10)}T23:59:59` : e.end
  const start = Date.parse(startRaw)
  const end = Date.parse(endRaw)
  if (!Number.isFinite(start)) return { startMs: null, endMs: null }
  return { startMs: start, endMs: Number.isFinite(end) ? end : start }
}

export function toStoredEvent(e: CalendarEvent): StoredEvent {
  const { startMs, endMs } = eventSpan(e)
  return { key: eventKey(e), calendarId: e.calendarId, startMs, endMs, event: e }
}

/** True when the event's span overlaps [minMs, maxMs). Events without a valid start never match. */
export function eventOverlapsWindow(e: CalendarEvent, minMs: number, maxMs: number): boolean {
  const { startMs, endMs } = eventSpan(e)
  if (startMs === null || endMs === null) return false
  return startMs < maxMs && endMs > minMs
}

export interface EventWriteDiff {
  puts: StoredEvent[]
  deletes: string[]
}

/**
 * Diff the next event list against what was last persisted. Events are compared by identity:
 * the store keeps object references, so an unchanged event is the same object and is not rewritten.
 */
export function diffEventWrites(persisted: Map<string, CalendarEvent>, next: CalendarEvent[]): EventWriteDiff {
  const nextKeys = new Set<string>()
  const puts: StoredEvent[] = []
  for (const e of next) {
    const key = eventKey(e)
    nextKeys.add(key)
    if (persisted.get(key) !== e) puts.push(toStoredEvent(e))
  }
  const deletes = [...persisted.keys()].filter((k) => !nextKeys.has(k))
  return { puts, deletes }
}

export type HydratePlan = 'use-stored' | 'migrate-legacy' | 'empty'

/**
 * First run after the IndexedDB upgrade: when the store is empty but the old localStorage
 * array still exists, that array is migrated in. Otherwise the store is authoritative.
 */
export function planHydrate(storedCount: number, legacyCount: number): HydratePlan {
  if (storedCount > 0) return 'use-stored'
  if (legacyCount > 0) return 'migrate-legacy'
  return 'empty'
}
