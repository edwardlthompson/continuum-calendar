// Maps desktop events to vault payloads and back. Pure: type-only imports, runs under node --test.
import type { CalendarEvent } from '@continuum/shared'
import type { EventPayload, EventRecord, LocalSnapshotItem } from '@continuum/core'

export const DEFAULT_CALENDAR_ID = 'local-default'

/** Only events this device owns go into the vault. Google and ICS rows keep their own sync. */
export function isSyncedEvent(e: CalendarEvent): boolean {
  return (e.source ?? 'local') === 'local'
}

export function localSnapshot(events: CalendarEvent[]): LocalSnapshotItem[] {
  return events.filter(isSyncedEvent).map((e) => {
    const { id, source: _source, occurrenceStart: _occurrence, ...rest } = e
    return { id, payload: rest as unknown as EventPayload }
  })
}

export function eventFromRecord(record: EventRecord): CalendarEvent {
  const payload = record.payload as unknown as CalendarEvent
  return {
    ...payload,
    id: record.id,
    source: 'local',
    calendarId: payload.calendarId || DEFAULT_CALENDAR_ID,
  }
}

/** Live records only: tombstones are deletions, not events. */
export function eventsFromRecords(records: EventRecord[]): CalendarEvent[] {
  return records.filter((r) => !r.deleted).map(eventFromRecord)
}

/** Replaces this device's synced events with `synced` and keeps every other source untouched. */
export function mergeSyncedEvents(current: CalendarEvent[], synced: CalendarEvent[]): CalendarEvent[] {
  return [...current.filter((e) => !isSyncedEvent(e)), ...synced]
}
