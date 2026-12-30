// Per-day event counts for a year, used by the Year-at-a-glance heatmap. Calendar-day math only.
import type { CalendarEvent } from './events.ts'
import { addDays, toYmd, type CalDay } from './rruleOccurrences.ts'

export interface YearDensity {
  /** Event count per local day, keyed `YYYY-MM-DD`. Only days inside the year appear. */
  counts: Record<string, number>
  max: number
}

const MAX_SPAN_DAYS = 366

function dayFromKey(key: string): CalDay {
  const [y, m, d] = key.slice(0, 10).split('-').map(Number)
  return { y: y!, mo0: m! - 1, d: d! }
}

function keyOf(day: CalDay): string {
  return `${day.y}-${String(day.mo0 + 1).padStart(2, '0')}-${String(day.d).padStart(2, '0')}`
}

/** Local calendar day for an instant. Uses the process timezone, like the rest of the calendar UI. */
function localDay(iso: string): CalDay {
  const d = new Date(iso)
  return { y: d.getFullYear(), mo0: d.getMonth(), d: d.getDate() }
}

function eventDayRange(ev: CalendarEvent): [CalDay, CalDay] {
  if (ev.allDay) {
    const start = dayFromKey(ev.start)
    if (!ev.end) return [start, start]
    // All-day ends are exclusive; a zero-length or inverted span still counts its start day.
    const last = addDays(dayFromKey(ev.end), -1)
    return [start, toYmd(last) >= toYmd(start) ? last : start]
  }
  const start = localDay(ev.start)
  const end = ev.end ? localDay(ev.end) : start
  return [start, toYmd(end) >= toYmd(start) ? end : start]
}

export function yearDensity(events: CalendarEvent[], year: number): YearDensity {
  const counts: Record<string, number> = {}
  let max = 0
  const yearStart = year * 10000 + 101
  const yearEnd = year * 10000 + 1231
  for (const ev of events) {
    if (!ev.start) continue
    const [first, last] = eventDayRange(ev)
    let cur = first
    for (let i = 0; i < MAX_SPAN_DAYS && toYmd(cur) <= toYmd(last); i++) {
      const ymd = toYmd(cur)
      if (ymd >= yearStart && ymd <= yearEnd) {
        const key = keyOf(cur)
        counts[key] = (counts[key] ?? 0) + 1
        if (counts[key]! > max) max = counts[key]!
      }
      cur = addDays(cur, 1)
    }
  }
  return { counts, max }
}

/** Shade level 0 (none) to 4 (busiest), relative to the busiest day in view. */
export function densityLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4))) as 1 | 2 | 3 | 4
}
