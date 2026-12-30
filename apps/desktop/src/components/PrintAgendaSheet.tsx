import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  buildAgendaSections,
  formatAgendaSectionTitle,
  localDateKey,
  type AgendaDaySection,
  type CalendarEvent,
} from '@continuum/shared'
import { formatEventTimeRange } from '../utils/timeFormat'
import { paginateAgendaSections } from '../print/printAgendaPages'
import { chunkDaysIntoWeeks, summarizeWeekCell } from '../print/printWeekChunks'

/** Rows per printed page: sized for A4/Letter at the print stylesheet's 12mm margins. */
const ROWS_PER_PAGE = 34

export type PrintSheetLayout = 'agenda' | 'week'

interface PrintAgendaSheetProps {
  layout: PrintSheetLayout
  events: CalendarEvent[]
  rangeDays: number
  showEmptyDays: boolean
  redactTitles: boolean
  use24HourFormat: boolean
}

function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T12:00:00`)
  d.setDate(d.getDate() + n)
  return localDateKey(d.getTime())
}

/**
 * Print-only agenda sheet. Mounted only while printing (see App `printAgendaSheet`);
 * `body.printing-agenda` hides the app root and the print stylesheet shows this sheet.
 */
export function PrintAgendaSheet({
  layout,
  events,
  rangeDays,
  showEmptyDays,
  redactTitles,
  use24HourFormat,
}: PrintAgendaSheetProps) {
  // Captured once per print: the sheet mounts only while printing.
  const [nowMs] = useState(() => Date.now())
  const todayKey = localDateKey(nowMs)

  // Weekly sheet: one fixed-height page per week, seven day columns, every day in range shown.
  const weeks = useMemo(() => {
    if (layout !== 'week') return []
    const days = buildAgendaSections(events, todayKey, addDays(todayKey, rangeDays), true)
    return chunkDaysIntoWeeks(days, 7)
  }, [layout, events, rangeDays, todayKey])

  const pages = useMemo(() => {
    if (layout === 'week') return []
    const sections = buildAgendaSections(events, todayKey, addDays(todayKey, rangeDays), showEmptyDays)
    return paginateAgendaSections(sections, ROWS_PER_PAGE)
  }, [layout, events, rangeDays, showEmptyDays, todayKey])

  const eventLine = (ev: CalendarEvent) => (
    <li key={`${ev.calendarId}-${ev.id}`} className="print-agenda-event">
      <span className="print-agenda-time">
        {formatEventTimeRange(ev.start, ev.end, use24HourFormat, ev.allDay)}
      </span>{' '}
      <span>{redactTitles ? '••••••••' : ev.title}</span>
    </li>
  )

  return createPortal(
    <div className="print-agenda-sheet" aria-hidden>
      {layout === 'week'
        ? weeks.map((week, weekIndex) => (
            <section key={`week-${weekIndex}`} className="print-week-page">
              <div className="print-week-grid">
                {week.map((day: AgendaDaySection) => (
                  <WeekCell
                    key={day.date}
                    day={day}
                    todayKey={todayKey}
                    eventLine={eventLine}
                  />
                ))}
              </div>
            </section>
          ))
        : pages.map((page, pageIndex) => (
            <section key={pageIndex} className="print-agenda-page">
              <ul>
                {page.map((row) => (
                  <li key={`${row.date}-${pageIndex}-${row.events[0]?.id ?? 'open'}`} className="print-agenda-day">
                    <h2>
                      {formatAgendaSectionTitle(row.date, todayKey)}
                      {row.continued ? ' (continued)' : ''}
                    </h2>
                    {row.isEmpty ? (
                      <p className="print-agenda-open">Open</p>
                    ) : (
                      <ul>{row.events.map((ev) => eventLine(ev))}</ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
    </div>,
    document.body,
  )
}

function WeekCell({
  day,
  todayKey,
  eventLine,
}: {
  day: AgendaDaySection
  todayKey: string
  eventLine: (ev: CalendarEvent) => ReactNode
}) {
  const { shown, hiddenCount } = summarizeWeekCell(day.events)
  return (
    <div className="print-week-cell">
      <h2>{formatAgendaSectionTitle(day.date, todayKey)}</h2>
      {day.isEmpty ? <p className="print-agenda-open">Open</p> : <ul>{shown.map((ev) => eventLine(ev))}</ul>}
      {hiddenCount > 0 ? <p className="print-week-more">+{hiddenCount} more</p> : null}
    </div>
  )
}
