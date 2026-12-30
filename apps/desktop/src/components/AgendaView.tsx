import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  CONTINUUM_OPEN_DAY_COLOR,
  buildAgendaSections,
  collapseEmptyAgendaSections,
  dayShouldShowOpen,
  formatAgendaSectionTitle,
  isEventPast,
  localDateKey,
  splitDayEventsAtNow,
  todayAgendaPhase,
  eventOccurrenceKey,
  type CalendarEvent,
  type CalendarListEntry,
  type WorkingHours,
} from '@continuum/shared'
import { EventRow, OpenDayButton } from './AgendaRows'
import { nextExtraDays, shouldExtendAgenda } from '../agenda/agendaWindow'
import {
  computeAgendaVirtualRange,
  resolveSectionHeights,
  sectionIndexForDate,
  sectionOffset,
} from '../agenda/agendaVirtual'
import { useMeasuredHeights } from '../agenda/useMeasuredHeights'

interface AgendaViewProps {
  events: CalendarEvent[]
  calendars: CalendarListEntry[]
  showEmptyDays: boolean
  rangeDays: number
  redactTitles: boolean
  density: 'compact' | 'comfortable'
  use24HourFormat?: boolean
  workingHours: WorkingHours
  conflictIds?: Set<string>
  onSelectEvent?: (event: CalendarEvent) => void
  /** Empty “Open” day row — schedule something in that slot. */
  onOpenDay?: (dateKey: string) => void
  focusDate?: string
  focusSeq?: number
}

function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T12:00:00`)
  d.setDate(d.getDate() + n)
  return localDateKey(d.getTime())
}

export function AgendaView({
  events,
  calendars,
  showEmptyDays,
  rangeDays,
  redactTitles,
  density,
  use24HourFormat = false,
  workingHours,
  conflictIds,
  onSelectEvent,
  onOpenDay,
  focusDate,
  focusSeq = 0,
}: AgendaViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const start = localDateKey(nowMs)
  // Infinite scroll: rows past the configured range appear as the user nears the bottom.
  const [extraDays, setExtraDays] = useState(0)
  const end = useMemo(() => addDays(start, rangeDays + extraDays), [start, rangeDays, extraDays])
  const scrollRef = useRef<HTMLDivElement>(null)
  const workEnd = workingHours.end || '17:00'

  const sections = useMemo(
    () => buildAgendaSections(events, start, end, showEmptyDays),
    [events, start, end, showEmptyDays],
  )
  const folded = useMemo(
    () =>
      collapseEmptyAgendaSections(sections, {
        todayKey: start,
        nowMs,
        workingHoursEnd: workEnd,
      }),
    [sections, start, nowMs, workEnd],
  )
  const [showFolded, setShowFolded] = useState(false)
  const visibleSections = showFolded ? sections : folded.visible

  // Only sections near the viewport are mounted; the rest are spacer padding.
  const rowPx = density === 'compact' ? 44 : 52
  const { measured, bindSection } = useMeasuredHeights()
  const heights = useMemo(
    () => resolveSectionHeights(visibleSections.map((s) => s.date), visibleSections.map((s) => s.events.length), rowPx, measured),
    [visibleSections, rowPx, measured],
  )
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportPx, setViewportPx] = useState(800)
  const range = useMemo(
    () => computeAgendaVirtualRange(heights, scrollTop, viewportPx),
    [heights, scrollTop, viewportPx],
  )
  const measureViewport = () => {
    const el = scrollRef.current
    if (!el) return
    setScrollTop(el.scrollTop)
    setViewportPx(el.clientHeight)
  }
  useEffect(() => {
    measureViewport()
    window.addEventListener('resize', measureViewport)
    return () => window.removeEventListener('resize', measureViewport)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Short lists never scroll, so no scroll event would extend them: grow until they can.
  useEffect(() => {
    const el = scrollRef.current
    if (el && shouldExtendAgenda(0, el.clientHeight, el.scrollHeight)) {
      setExtraDays((d) => nextExtraDays(d))
    }
  }, [visibleSections.length, extraDays])

  const colorByCal = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of calendars) m.set(c.id, c.color)
    return m
  }, [calendars])

  const pad = density === 'compact' ? 'py-1' : 'py-2'

  // Jump to a day: set the estimated offset first so its row mounts, then refine with scrollIntoView.
  const pendingFocusRef = useRef<string | null>(null)
  useEffect(() => {
    if (!focusDate) return
    const el = scrollRef.current
    const idx = sectionIndexForDate(
      visibleSections.map((s) => s.date),
      focusDate,
    )
    if (!el || idx < 0) {
      document.getElementById(`agenda-${focusDate}`)?.scrollIntoView({ block: 'start' })
      return
    }
    const top = sectionOffset(heights, idx)
    el.scrollTop = top
    setScrollTop(top)
    pendingFocusRef.current = focusDate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusDate, focusSeq])
  useEffect(() => {
    const want = pendingFocusRef.current
    if (!want) return
    const node = document.getElementById(`agenda-${want}`)
    if (node) {
      node.scrollIntoView({ block: 'start' })
      pendingFocusRef.current = null
    }
  })

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-auto rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] p-3"
      onScroll={(e) => {
        const el = e.currentTarget
        setScrollTop(el.scrollTop)
        setViewportPx(el.clientHeight)
        if (shouldExtendAgenda(el.scrollTop, el.clientHeight, el.scrollHeight)) {
          setExtraDays((d) => nextExtraDays(d))
        }
      }}
    >
      <ul
        className="space-y-3"
        style={{ paddingTop: range.topPad, paddingBottom: range.bottomPad }}
      >
        {visibleSections.slice(range.start, range.end).map((section) => {
          const isToday = section.date === start
          const jumpTarget = focusDate === section.date
          const header = formatAgendaSectionTitle(section.date, start)
          const phase = isToday
            ? todayAgendaPhase(section.events, nowMs, workEnd, start)
            : null

          const showOpen =
            showEmptyDays &&
            !(isToday && phase === 'empty') &&
            dayShouldShowOpen(section.events)

          let body: ReactNode
          if (isToday && phase === 'empty') {
            body = <OpenDayButton dateKey={section.date} pad={pad} onOpenDay={onOpenDay} />
          } else if (isToday && phase === 'open') {
            body = <OpenDayButton dateKey={section.date} pad={pad} onOpenDay={onOpenDay} />
          } else if (!isToday && section.isEmpty) {
            body = <OpenDayButton dateKey={section.date} pad={pad} onOpenDay={onOpenDay} />
          } else if (isToday && phase === 'active') {
            const { past, future } = splitDayEventsAtNow(section.events, nowMs)
            body = (
              <ul className="space-y-1">
                {past.map((ev) => (
                  <EventRow
                    key={`${ev.calendarId}-${ev.id}`}
                    ev={ev}
                    bar={colorByCal.get(ev.calendarId) ?? CONTINUUM_OPEN_DAY_COLOR}
                    pad={pad}
                    redactTitles={redactTitles}
                    use24HourFormat={use24HourFormat}
                    dimmed
                    conflict={conflictIds?.has(eventOccurrenceKey(ev))}
                    onSelectEvent={onSelectEvent}
                  />
                ))}
                <li
                  className="my-1 h-0.5 w-full rounded-full bg-red-600"
                  aria-hidden
                  role="separator"
                />
                {future.map((ev) => (
                  <EventRow
                    key={`${ev.calendarId}-${ev.id}`}
                    ev={ev}
                    bar={colorByCal.get(ev.calendarId) ?? CONTINUUM_OPEN_DAY_COLOR}
                    pad={pad}
                    redactTitles={redactTitles}
                    use24HourFormat={use24HourFormat}
                    dimmed={false}
                    conflict={conflictIds?.has(eventOccurrenceKey(ev))}
                    onSelectEvent={onSelectEvent}
                  />
                ))}
                {showOpen ? (
                  <li>
                    <OpenDayButton dateKey={section.date} pad={pad} onOpenDay={onOpenDay} />
                  </li>
                ) : null}
              </ul>
            )
          } else {
            body = (
              <ul className="space-y-1">
                {section.events.map((ev) => (
                  <EventRow
                    key={`${ev.calendarId}-${ev.id}`}
                    ev={ev}
                    bar={colorByCal.get(ev.calendarId) ?? CONTINUUM_OPEN_DAY_COLOR}
                    pad={pad}
                    redactTitles={redactTitles}
                    use24HourFormat={use24HourFormat}
                    dimmed={isEventPast(ev, nowMs)}
                    conflict={conflictIds?.has(eventOccurrenceKey(ev))}
                    onSelectEvent={onSelectEvent}
                  />
                ))}
                {showOpen ? (
                  <li>
                    <OpenDayButton dateKey={section.date} pad={pad} onOpenDay={onOpenDay} />
                  </li>
                ) : null}
              </ul>
            )
          }

          return (
            <li id={`agenda-${section.date}`} key={section.date} data-agenda-date={section.date} ref={bindSection(section.date)} className={jumpTarget ? 'rounded-lg ring-2 ring-[var(--cc-brand-now)]' : undefined}>
              <h3 className={`mb-1 text-sm font-semibold ${isToday ? 'text-[var(--cc-accent)]' : 'text-[var(--cc-text)]'}`}>
                {header}
              </h3>
              {body}
            </li>
          )
        })}
        {!showFolded && folded.foldedCount > 0 ? (
          <li>
            <button
              type="button"
              className={`cc-open w-full rounded-md px-1 text-left text-sm font-medium hover:bg-[var(--cc-accent-soft)] ${pad}`}
              onClick={() => setShowFolded(true)}
            >
              Show {folded.foldedCount} Open days
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}
