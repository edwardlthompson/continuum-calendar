/**
 * Maps local CalDAV edits onto queued writes: builds the iCalendar body with the server UID kept
 * verbatim, and finds where an existing event lives on the server so its ETag can guard the write.
 */
import type { CalendarEvent } from '@continuum/shared'
import type { CalDavSyncState } from './caldavCollect.ts'
import { enqueueCalDavOp, loadCalDavWriteQueue, saveCalDavWriteQueue, type CalDavWriteOp } from './caldavWriteQueue.ts'
import { loadCalDavSyncState } from './caldavState.ts'
import { alarmLinesForReminders } from './icsParse.ts'

/** Locate a server member by UID. Returns its object URL, collection URL and ETag. */
export function findCalDavMember(state: CalDavSyncState, uid: string): { collection: string; url: string; etag?: string } | undefined {
  for (const [collection, col] of Object.entries(state)) {
    for (const [url, member] of Object.entries(col.members)) {
      if (new RegExp(`^UID:${escapeRe(uid)}\\s*$`, 'm').test(member.ics)) return { collection, url, etag: member.etag }
    }
  }
  return undefined
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatIcsDate(iso: string, allDay?: boolean): string {
  if (allDay) return iso.slice(0, 10).replace(/-/g, '')
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** Single-event VCALENDAR with the UID unchanged, so the server object keeps its identity. */
export function eventToCalDavIcs(ev: CalendarEvent): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Continuum Calendar//EN', 'BEGIN:VEVENT', `UID:${ev.id}`]
  lines.push(`DTSTAMP:${formatIcsDate(new Date().toISOString())}`)
  lines.push(`SUMMARY:${(ev.title || '').replace(/\r?\n/g, ' ')}`)
  if (ev.description) lines.push(`DESCRIPTION:${ev.description.replace(/\r?\n/g, '\\n')}`)
  if (ev.location) lines.push(`LOCATION:${ev.location.replace(/\r?\n/g, ' ')}`)
  for (const rule of ev.recurrence ?? []) {
    const trimmed = rule.trim()
    if (!trimmed) continue
    lines.push(trimmed.startsWith('RRULE:') ? trimmed : `RRULE:${trimmed}`)
  }
  if (ev.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(ev.start, true)}`)
    lines.push(`DTEND;VALUE=DATE:${formatIcsDate(ev.end, true)}`)
  } else {
    lines.push(`DTSTART:${formatIcsDate(ev.start)}`)
    lines.push(`DTEND:${formatIcsDate(ev.end)}`)
  }
  lines.push(...alarmLinesForReminders(ev.reminders))
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return lines.join('\r\n')
}

/**
 * Queue a create or edit. A known member keeps its URL and ETag; a new event goes to the account's
 * first collection as `<uid>.ics`, the naming most servers use.
 */
export function queueCalDavSave(accountId: string, ev: CalendarEvent): CalDavWriteOp | undefined {
  const state = loadCalDavSyncState(accountId)
  const existing = findCalDavMember(state, ev.id)
  const collection = existing?.collection ?? Object.keys(state)[0]
  if (!collection) return undefined
  const url = existing?.url ?? `${collection}${encodeURIComponent(ev.id)}.ics`
  const op: CalDavWriteOp = { kind: 'put', eventId: ev.id, url, ics: eventToCalDavIcs(ev), etag: existing?.etag }
  saveCalDavWriteQueue(accountId, enqueueCalDavOp(loadCalDavWriteQueue(accountId), op))
  return op
}

/**
 * Queue a delete. Returns false when the event has no server copy: a create that never left the
 * device is dropped from the queue and nothing is sent.
 */
export function queueCalDavDelete(accountId: string, eventId: string): boolean {
  const queue = loadCalDavWriteQueue(accountId)
  const existing = findCalDavMember(loadCalDavSyncState(accountId), eventId)
  if (!existing) {
    const unsent = queue.filter((q) => !(q.eventId === eventId && q.kind === 'put' && q.etag === undefined))
    saveCalDavWriteQueue(accountId, unsent)
    return false
  }
  const op: CalDavWriteOp = { kind: 'delete', eventId, url: existing.url, etag: existing.etag }
  saveCalDavWriteQueue(accountId, enqueueCalDavOp(queue, op))
  return true
}

