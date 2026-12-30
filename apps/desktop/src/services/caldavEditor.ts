/** App-facing helpers for editing CalDAV events: which account owns a calendar, and what blocks an edit. */
import type { CalendarEvent } from '@continuum/shared'
import { loadCalDavAccounts, type CalDavAccount } from './caldav'
import { calDavCalendarId } from './caldavSync'

export function caldavAccountFor(calendarId: string | undefined): CalDavAccount | undefined {
  if (!calendarId?.startsWith('caldav-')) return undefined
  return loadCalDavAccounts().find((a) => calDavCalendarId(a) === calendarId)
}

/**
 * Recurring CalDAV series are not written yet: the object body would lose its RRULE, and the series
 * scope prompts only exist for local events. Single events are fully supported.
 */
export function caldavBlockReason(ev: Partial<CalendarEvent>, existing?: CalendarEvent): string | undefined {
  const recurring = Boolean(
    ev.recurrence?.length || ev.recurringEventId || existing?.recurrence?.length || existing?.recurringEventId,
  )
  return recurring ? 'Recurring CalDAV events are read-only for now' : undefined
}
