import type { CalendarEvent } from '@continuum/shared'

/** Google automated birthday rows are tagged `eventType: 'birthday'` (see `ics.ts`, `googleCalendar.ts`). */
function isBirthdayTagged(e: CalendarEvent): boolean {
  return (e.eventType ?? '').toLowerCase() === 'birthday'
}

/**
 * Pure duplicate detection for the event store. "Same event" = same normalized title,
 * all-day flag, start/end instant (or date), and recurrence — ignoring id, calendar and source,
 * so a Google copy and an ICS-import copy of one event collide.
 */

const SOURCE_RANK: Record<string, number> = { google: 0, caldav: 1, local: 2, holidays: 3, ics_import: 4 }

/** Title words that mark a birthday in any locale Google Contacts uses. */
const BIRTHDAY_TITLE =
  /(^|[^\p{L}])(birthdays?|geburtstage?|anniversaire|cumpleaños|compleanno|verjaardag|urodziny)(?![\p{L}])/iu

function instantKey(iso: string): string {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? String(t) : iso
}

export function eventContentKey(e: CalendarEvent): string {
  const title = (e.title ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
  const when = e.allDay
    ? `${e.start.slice(0, 10)}|${e.end.slice(0, 10)}`
    : `${instantKey(e.start)}|${instantKey(e.end)}`
  const rule = (e.recurrence ?? []).join(';')
  return [title, e.allDay ? 'allday' : 'timed', when, rule].join('\u0000')
}

function sourceRank(e: CalendarEvent): number {
  return SOURCE_RANK[e.source ?? 'local'] ?? 5
}

export interface DuplicateCleanupPlan {
  /** Number of distinct events that have at least one extra copy. */
  groupCount: number
  /** Non-Google extra copies that can be removed locally. */
  remove: CalendarEvent[]
  /** Extra copies that are Google events; they must be deleted in Google Calendar. */
  googleCopies: number
}

/** Keep the most authoritative copy per group (Google > CalDAV > local > ICS); mark the rest. */
export function planDuplicateCleanup(events: CalendarEvent[]): DuplicateCleanupPlan {
  const groups = new Map<string, CalendarEvent[]>()
  for (const e of events) {
    const key = eventContentKey(e)
    const bucket = groups.get(key)
    if (bucket) bucket.push(e)
    else groups.set(key, [e])
  }
  const remove: CalendarEvent[] = []
  let googleCopies = 0
  let groupCount = 0
  for (const bucket of groups.values()) {
    if (bucket.length < 2) continue
    groupCount++
    const [, ...extras] = [...bucket].sort((a, b) => sourceRank(a) - sourceRank(b))
    for (const e of extras) {
      if (e.source === 'google') googleCopies++
      else remove.push(e)
    }
  }
  return { groupCount, remove, googleCopies }
}

/** Imported birthday rows (read-only ICS copies), including ones saved before tagging existed. */
export function findImportedBirthdayEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(
    (e) => e.source === 'ics_import' && (isBirthdayTagged(e) || BIRTHDAY_TITLE.test(e.title ?? '')),
  )
}

/**
 * Drop incoming ICS rows that would duplicate an event already stored (any source), or
 * that are Google birthdays while birthdays are hidden. Also dedupes within the batch.
 */
export function filterIncomingIcsEvents(
  incoming: CalendarEvent[],
  existing: CalendarEvent[],
  opts: { skipBirthdays: boolean },
): { accepted: CalendarEvent[]; skippedDuplicates: number; skippedBirthdays: number } {
  // content key -> refs of rows already holding that content. A row with the same ref is the same
  // event (UID re-import / edit), so it is accepted and upserted in place rather than skipped.
  const seen = new Map<string, Set<string>>()
  const remember = (e: CalendarEvent) => {
    const key = eventContentKey(e)
    const refs = seen.get(key) ?? new Set<string>()
    refs.add(`${e.calendarId}:${e.id}`)
    seen.set(key, refs)
  }
  existing.forEach(remember)
  const accepted: CalendarEvent[] = []
  let skippedDuplicates = 0
  let skippedBirthdays = 0
  for (const e of incoming) {
    if (opts.skipBirthdays && isBirthdayTagged(e)) {
      skippedBirthdays++
      continue
    }
    const refs = seen.get(eventContentKey(e))
    const ref = `${e.calendarId}:${e.id}`
    if (refs && [...refs].some((r) => r !== ref)) {
      skippedDuplicates++
      continue
    }
    remember(e)
    accepted.push(e)
  }
  return { accepted, skippedDuplicates, skippedBirthdays }
}

/**
 * Which calendar:id pairs should get a peer tombstone after removing `removed` rows from a store
 * whose remaining rows are `kept`. A tombstone is keyed by calendarId:id, so an id still held by a
 * kept row must not be tombstoned (that would make peers drop the surviving event too).
 */
export function tombstoneTargets(
  removed: CalendarEvent[],
  kept: CalendarEvent[],
): Array<{ calendarId: string; id: string }> {
  const keptIds = new Set(kept.map((e) => `${e.calendarId}:${e.id}`))
  const seen = new Set<string>()
  const out: Array<{ calendarId: string; id: string }> = []
  for (const e of removed) {
    const key = `${e.calendarId}:${e.id}`
    if (keptIds.has(key) || seen.has(key)) continue
    seen.add(key)
    out.push({ calendarId: e.calendarId, id: e.id })
  }
  return out
}
