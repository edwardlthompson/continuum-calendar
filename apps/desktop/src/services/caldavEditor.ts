/** App-facing helpers for editing CalDAV events: which account owns a calendar, and what blocks an edit. */
import type { CalendarEvent } from '@continuum/shared'
import { loadCalDavAccounts, type CalDavAccount } from './caldav'
import { calDavCalendarId } from './caldavSync'

export function caldavAccountFor(calendarId: string | undefined): CalDavAccount | undefined {
  if (!calendarId?.startsWith('caldav-')) return undefined
  return loadCalDavAccounts().find((a) => calDavCalendarId(a) === calendarId)
}

/**
 * Master recurring CalDAV events serialize RRULE + VALARM on PUT, so full-series edits are allowed.
 * Only detached single-instance overrides (`recurringEventId`) remain blocked until RECURRENCE-ID
 * override support is added.
 */
export function caldavBlockReason(ev: Partial<CalendarEvent>, existing?: CalendarEvent): string | undefined {
  const detachedInstance = Boolean(ev.recurringEventId || existing?.recurringEventId)
  return detachedInstance
    ? 'Single-instance edits to a recurring CalDAV series are not supported yet; edit the master event instead'
    : undefined
}
