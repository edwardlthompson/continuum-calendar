import type { CalendarEvent } from './events.ts'
import {
  dayBefore,
  freqFromRrule,
  monthlyModeFromRrule,
  occurrenceDateKey,
  rruleFromParts,
} from './recurrence.ts'
import { parseRrule } from './rruleParse.ts'
import { expandRruleDays, toYmd } from './rruleOccurrences.ts'

export type RecurrenceEditScope = 'this' | 'following' | 'all'

function localDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseEventStart(iso: string, allDay?: boolean): Date {
  if (allDay || /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, mo, d] = iso.slice(0, 10).split('-').map(Number)
    return new Date(y, (mo ?? 1) - 1, d ?? 1)
  }
  const dt = new Date(iso)
  return Number.isNaN(dt.getTime()) ? new Date() : dt
}

function formatOccurrence(base: Date, allDay?: boolean): string {
  if (allDay) return localDateKey(base)
  return base.toISOString()
}

interface WallParts {
  y: number
  mo0: number
  d: number
  h: number
  mi: number
  s: number
  ms: number
}

function wallParts(date: Date): WallParts {
  return {
    y: date.getFullYear(),
    mo0: date.getMonth(),
    d: date.getDate(),
    h: date.getHours(),
    mi: date.getMinutes(),
    s: date.getSeconds(),
    ms: date.getMilliseconds(),
  }
}

const DAY_MS = 86_400_000

/** Whole calendar days from `a` to `b` (both local dates), ignoring time of day. */
function calendarDayDiff(a: WallParts, b: WallParts): number {
  return Math.round((Date.UTC(b.y, b.mo0, b.d) - Date.UTC(a.y, a.mo0, a.d)) / DAY_MS)
}

export function expandRecurringEvents(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date,
): CalendarEvent[] {
  const out: CalendarEvent[] = []
  const capYmd = toYmd(wallParts(rangeEnd))
  for (const ev of events) {
    const rule = parseRrule(ev.recurrence)
    if (!rule || ev.source === 'google') {
      out.push(ev)
      continue
    }
    const skip = new Set((ev.recurrenceExceptions ?? []).map((d) => d.slice(0, 10)))
    const start = parseEventStart(ev.start, ev.allDay)
    const end = parseEventStart(ev.end, ev.allDay)
    const startWall = wallParts(start)
    const endWall = wallParts(end)
    const durationMs = Math.max(0, end.getTime() - start.getTime())
    const endDayOffset = Math.max(0, calendarDayDiff(startWall, endWall))
    for (const ymd of expandRruleDays(startWall, rule, capYmd)) {
      const day = { y: Math.floor(ymd / 10000), mo0: Math.floor((ymd % 10000) / 100) - 1, d: ymd % 100 }
      const key = localDateKey(new Date(day.y, day.mo0, day.d))
      if (skip.has(key)) continue
      let occStart: Date
      let occEnd: Date
      if (ev.allDay) {
        occStart = new Date(day.y, day.mo0, day.d)
        occEnd = new Date(day.y, day.mo0, day.d + endDayOffset)
      } else {
        occStart = new Date(day.y, day.mo0, day.d, startWall.h, startWall.mi, startWall.s, startWall.ms)
        occEnd = new Date(
          day.y,
          day.mo0,
          day.d + endDayOffset,
          endWall.h,
          endWall.mi,
          endWall.s,
          endWall.ms,
        )
        if (occEnd.getTime() < occStart.getTime()) occEnd = new Date(occStart.getTime() + durationMs)
      }
      if (occEnd.getTime() < rangeStart.getTime() || occStart.getTime() > rangeEnd.getTime()) continue
      out.push({
        ...ev,
        id: `${ev.id}::${formatOccurrence(occStart, ev.allDay)}`,
        start: formatOccurrence(occStart, ev.allDay),
        end: formatOccurrence(occEnd, ev.allDay),
      })
    }
  }
  return out
}

export function applyRecurrenceEdit(
  scope: RecurrenceEditScope,
  master: CalendarEvent,
  occurrenceStart: string,
  draft: CalendarEvent,
): CalendarEvent[] {
  const occ = occurrenceDateKey(occurrenceStart)
  if (scope === 'all' || !master.recurrence?.length) {
    return [{ ...draft, id: master.id, recurrence: draft.recurrence ?? master.recurrence }]
  }
  if (scope === 'this') {
    const exceptions = [...new Set([...(master.recurrenceExceptions ?? []), occ])]
    const single: CalendarEvent = {
      ...draft,
      id: `${master.id}-exc-${occ}`,
      recurrence: undefined,
      recurrenceExceptions: undefined,
    }
    return [{ ...master, recurrenceExceptions: exceptions }, single]
  }
  const until = dayBefore(occ)
  const head: CalendarEvent = {
    ...master,
    recurrence: rruleFromParts({
      freq: freqFromRrule(master.recurrence),
      until,
      monthly: monthlyModeFromRrule(master.recurrence),
      start: master.start,
    }),
  }
  const tail: CalendarEvent = {
    ...draft,
    id: `${master.id}-from-${occ}`,
    start: draft.start,
    end: draft.end,
  }
  return [head, tail]
}
