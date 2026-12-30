// Pure helpers for the tray flyout: today's rows and a quick-add event. Runs under node --test.
import type { CalendarEvent } from '@continuum/shared'
import { toLocalDateTimeValue } from '../utils/dateTimeLocal.ts'

export const QUICK_ADD_MINUTES = 60
export const FLYOUT_CALENDAR_ID = 'local-default'

/** Local YYYY-MM-DD key for a Date. */
export function dayKeyFromDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** [start of today, start of tomorrow) in local time. */
export function todayRange(now: Date): { minMs: number; maxMs: number } {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { minMs: start.getTime(), maxMs: end.getTime() }
}

/** [start of dayKey, start of next day) in local time. Falls back to todayRange when invalid. */
export function dayRange(dayKey: string, fallbackNow: Date = new Date()): { minMs: number; maxMs: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey)
  if (!match) return todayRange(fallbackNow)
  const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { minMs: start.getTime(), maxMs: end.getTime() }
}

export interface FlyoutRow {
  id: string
  title: string
  /** "All day" or a short local time such as "2:30 PM". */
  when: string
  allDay: boolean
  sortKey: number
}

export function agendaRows(events: CalendarEvent[], formatTime: (d: Date) => string = defaultTime): FlyoutRow[] {
  const rows: FlyoutRow[] = events.map((e) => {
    const start = Date.parse(e.allDay ? `${e.start.slice(0, 10)}T00:00:00` : e.start)
    return {
      id: `${e.calendarId}:${e.id}`,
      title: e.title || '(no title)',
      when: e.allDay ? 'All day' : formatTime(new Date(start)),
      allDay: !!e.allDay,
      sortKey: Number.isFinite(start) ? start : Number.MAX_SAFE_INTEGER,
    }
  })
  // All-day rows first, then by start time.
  return rows.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.sortKey - b.sortKey)
}

function defaultTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

/** Next whole hour after `now` (never the current one), so a quick add never lands in the past. */
export function nextHour(now: Date): Date {
  const d = new Date(now)
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  return d
}

/** Quick-add event for `title`, starting at the next whole hour. Returns null for a blank title. */
export function quickAddEvent(title: string, now: Date, id: string): CalendarEvent | null {
  const trimmed = title.trim()
  if (!trimmed) return null
  const start = nextHour(now)
  const end = new Date(start.getTime() + QUICK_ADD_MINUTES * 60_000)
  return {
    id,
    calendarId: FLYOUT_CALENDAR_ID,
    title: trimmed,
    start: toLocalDateTimeValue(start),
    end: toLocalDateTimeValue(end),
    allDay: false,
    source: 'local',
  }
}

/**
 * Quick-add event targeting `dayKey`: uses the next whole hour when `dayKey` is today,
 * or 09:00–10:00 local time when scheduling onto another day selected in the mini-month.
 */
export function quickAddEventForDay(
  title: string,
  dayKey: string,
  now: Date,
  id: string,
): CalendarEvent | null {
  if (dayKey === dayKeyFromDate(now)) return quickAddEvent(title, now, id)
  const trimmed = title.trim()
  if (!trimmed) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey)
  if (!match) return quickAddEvent(title, now, id)
  const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 9, 0, 0, 0)
  const end = new Date(start.getTime() + QUICK_ADD_MINUTES * 60_000)
  return {
    id,
    calendarId: FLYOUT_CALENDAR_ID,
    title: trimmed,
    start: toLocalDateTimeValue(start),
    end: toLocalDateTimeValue(end),
    allDay: false,
    source: 'local',
  }
}
