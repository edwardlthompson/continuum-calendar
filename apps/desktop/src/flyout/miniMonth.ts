// Pure helpers for the flyout's mini-month. No DOM or Tauri imports, so it runs under node --test.
import type { CalendarEvent } from '@continuum/shared'

export interface MiniMonthDay {
  key: string
  day: number
  inMonth: boolean
  isToday: boolean
}

/** Local calendar day as YYYY-MM-DD. */
export function localDayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Six weeks of days for the month containing `anchor`, starting on `firstDayOfWeek`
 * (0 = Sunday, 1 = Monday). Six rows keep the grid height constant between months.
 */
export function miniMonthWeeks(anchor: Date, today: Date, firstDayOfWeek: 0 | 1 = 1): MiniMonthDay[][] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const offset = (first.getDay() - firstDayOfWeek + 7) % 7
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset)
  const todayKey = localDayKey(today)
  const weeks: MiniMonthDay[][] = []
  for (let w = 0; w < 6; w += 1) {
    const week: MiniMonthDay[] = []
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d)
      const key = localDayKey(date)
      week.push({ key, day: date.getDate(), inMonth: date.getMonth() === first.getMonth(), isToday: key === todayKey })
    }
    weeks.push(week)
  }
  return weeks
}

/** Weekday labels in the same order as the grid columns. */
export function weekdayLabels(firstDayOfWeek: 0 | 1 = 1, locale = 'en-US'): string[] {
  // 2024-01-07 is a Sunday, so offsetting by firstDayOfWeek lines the labels up with the grid.
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 7 + ((firstDayOfWeek + i) % 7)).toLocaleDateString(locale, { weekday: 'short' }),
  )
}

/** Day keys on which an event starts. Multi-day events mark their first day only. */
export function daysWithEvents(events: Pick<CalendarEvent, 'start' | 'allDay'>[]): Set<string> {
  const keys = new Set<string>()
  for (const e of events) {
    const key = e.allDay ? e.start.slice(0, 10) : localDayKey(new Date(e.start))
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) keys.add(key)
  }
  return keys
}

/** Shift an anchor by whole months, clamped to the 1st so short months never skip. */
export function shiftMonth(anchor: Date, delta: number): Date {
  return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1)
}

/** [start of the anchor month, start of the next month) in local time. */
export function monthRange(anchor: Date): { minMs: number; maxMs: number } {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1)
  return { minMs: start.getTime(), maxMs: end.getTime() }
}
