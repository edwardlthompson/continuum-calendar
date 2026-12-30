import { useState, useMemo, useRef, useEffect } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import dayGridPlugin from '@fullcalendar/daygrid'
import multiMonthPlugin from '@fullcalendar/multimonth'
import { rulerZoneList } from '@continuum/shared'
import { TimezoneRuler } from './TimezoneRuler'
import interactionPlugin from '@fullcalendar/interaction'
import type { DateSelectArg, EventClickArg, EventInput } from '@fullcalendar/core'
import { eventOccurrenceKey, localDateKey } from '@continuum/shared'
import { fullCalendarTimeFormats } from '../utils/timeFormat'
import { fullDaySlotWindow, isGridEventEditable, weekScrollFocusTime } from '../grid/gridMove'
import { weekAnchor } from './weekNav'
import { TaskTray } from './TaskTray'
import { taskBlockRange } from '../services/taskTimeBlock'
import { TASKS_CALENDAR_ID } from '../services/googleTasksMap'
import { renderWeekEventContent } from './weekViewEventContent'
import type { RollingWeekViewProps } from './rollingWeekProps'

/** Hourly slots in fit24 so 24 rows fill the pane without a forced CSS height. */
const FIT_SLOT_DURATION = '01:00:00'
const SCROLL_SLOT_DURATION = '00:30:00'

export function RollingWeekView({
  events,
  calendars = [],
  rollingWeekFromToday = true,
  redactTitles = false,
  use24HourFormat = false,
  firstDayOfWeek = 0,
  weeklyViewDays = 7,
  conflictIds,
  workingHours,
  weekHourDisplay = 'scroll',
  extraTimeZones = [],
  moveBusy = false,
  onSelectEvent,
  onSelectSlot,
  onTaskDrop,
  onMoveEvent,
  calendarView = 'rollingWeek',
  focusDate,
  focusSeq = 0,
  focusScrollTime,
  onShiftDays,
}: RollingWeekViewProps) {
  const [hideWeekends, setHideWeekends] = useState(false)
  const [tempTimeZone, setTempTimeZone] = useState<'local' | string>('local')
  const homeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const rulerZones = useMemo(
    () => rulerZoneList(homeZone, tempTimeZone, extraTimeZones),
    [homeZone, tempTimeZone, extraTimeZones],
  )
  const calendarRef = useRef<FullCalendar>(null)
  const openTasks = useMemo(() => events.filter((e) => e.calendarId === TASKS_CALENDAR_ID), [events])
  const onShiftDaysRef = useRef(onShiftDays)
  useEffect(() => {
    onShiftDaysRef.current = onShiftDays
  }, [onShiftDays])
  const today = useMemo(
    () => weekAnchor(rollingWeekFromToday, firstDayOfWeek),
    [rollingWeekFromToday, firstDayOfWeek],
  )
  const weekNavButtons = useMemo(
    () => ({
      prevDay: {
        text: '‹',
        hint: 'Previous day',
        click: () => onShiftDaysRef.current?.(-1),
      },
      nextDay: {
        text: '›',
        hint: 'Next day',
        click: () => onShiftDaysRef.current?.(1),
      },
    }),
    [],
  )
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events])
  const colorByCal = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of calendars) m.set(c.id, c.color)
    return m
  }, [calendars])
  const fcEvents = useMemo<EventInput[]>(
    () =>
      events.map((e) => {
        const calColor = colorByCal.get(e.calendarId)
        const conflict = conflictIds?.has(eventOccurrenceKey(e))
        const editable = !moveBusy && isGridEventEditable(e, calendars)
        return {
          id: e.id,
          title: redactTitles ? '••••••••' : e.title,
          start: e.start,
          end: e.end,
          allDay: e.allDay,
          backgroundColor: conflict ? '#ca8a04' : calColor,
          borderColor: conflict ? '#eab308' : calColor,
          classNames: conflict ? ['cc-conflict-event'] : undefined,
          editable,
          startEditable: editable,
          durationEditable: editable,
          extendedProps: { conflict: Boolean(conflict), location: e.location },
        }
      }),
    [events, redactTitles, conflictIds, colorByCal, calendars, moveBusy],
  )
  const slotWindow = useMemo(() => fullDaySlotWindow(), [])
  const scrollMode = weekHourDisplay === 'scroll'
  const defaultScrollTime = useMemo(
    () => weekScrollFocusTime(workingHours),
    [workingHours],
  )

  function handleEventClick(arg: EventClickArg) {
    const ev = byId.get(arg.event.id)
    if (ev) onSelectEvent?.(ev)
  }

  function handleSelect(arg: DateSelectArg) {
    onSelectSlot?.(arg.start, arg.end)
  }

  function handleMove(info: {
    event: {
      id: string
      start: Date | null
      end: Date | null
      allDay: boolean
      startStr: string
      endStr: string
    }
    revert: () => void
  }) {
    try {
      const ev = byId.get(info.event.id)
      if (!ev) {
        info.revert()
        return
      }
      onMoveEvent?.(
        ev,
        {
          eventId: info.event.id,
          start: info.event.start,
          end: info.event.end,
          allDay: info.event.allDay,
          startStr: info.event.startStr,
          endStr: info.event.endStr,
        },
        info.revert,
      )
    } catch {
      info.revert()
    }
  }

  const timeFormats = fullCalendarTimeFormats(use24HourFormat)
  const slotDuration = scrollMode ? SCROLL_SLOT_DURATION : FIT_SLOT_DURATION
  // Fit 24h: expandRows sizes the slots table to the liquid pane on every layout/resize.
  // Scroll: fixed CSS row height; expandRows off so the grid scrolls.
  const expandRows = !scrollMode

  useEffect(() => {
    const api = calendarRef.current?.getApi()
    if (!api) return
    if (calendarView && api.view.type !== calendarView) api.changeView(calendarView)
    if (focusDate) api.gotoDate(focusDate)
    if (calendarView === 'rollingWeek' && scrollMode) {
      api.scrollToTime(focusScrollTime || defaultScrollTime)
    }
  }, [calendarView, focusDate, focusScrollTime, focusSeq, scrollMode, defaultScrollTime])

  useEffect(() => {
    const api = calendarRef.current?.getApi()
    if (!api || calendarView !== 'rollingWeek') return
    api.setOption('slotDuration', slotDuration)
    api.setOption('expandRows', expandRows)
  }, [slotDuration, expandRows, calendarView])

  return (
    <div
      className={`h-full min-h-0 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-sm ${
        scrollMode ? 'cc-week-scroll' : 'cc-week-fit24'
      }`}
    >
      {rulerZones.map((zone) => (
        <TimezoneRuler
          key={zone}
          homeZone={homeZone}
          otherZone={zone}
          dateKey={focusDate ? focusDate.slice(0, 10) : localDateKey(today.getTime())}
        />
      ))}
      <div className="flex items-center justify-between mb-2 gap-2">
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs opacity-70 cursor-pointer">
            <input
              type="checkbox"
              checked={hideWeekends}
              onChange={(e) => setHideWeekends(e.target.checked)}
              className="rounded border-gray-300"
            />
            Hide Weekends
          </label>
          <select
            value={tempTimeZone}
            onChange={(e) => setTempTimeZone(e.target.value)}
            className="text-xs rounded border border-[var(--cc-border)] bg-transparent p-0.5 opacity-70"
          >
            <option value="local">Local Time</option>
            <option value="UTC">UTC</option>
            <option value="America/New_York">New York (EST/EDT)</option>
            <option value="America/Los_Angeles">Los Angeles (PST/PDT)</option>
            <option value="America/Chicago">Chicago (CST/CDT)</option>
            <option value="Europe/London">London (GMT/BST)</option>
            <option value="Europe/Paris">Paris (CET/CEST)</option>
            <option value="Europe/Berlin">Berlin (CET/CEST)</option>
            <option value="Asia/Tokyo">Tokyo (JST)</option>
            <option value="Asia/Kolkata">Mumbai (IST)</option>
            <option value="Asia/Shanghai">Shanghai (CST)</option>
            <option value="Australia/Sydney">Sydney (AEST/AEDT)</option>
          </select>
        </div>
      </div>
      {calendarView === 'rollingWeek' ? <TaskTray tasks={openTasks} /> : null}
      <FullCalendar
        key={`${today.toISOString()}-${use24HourFormat}-${firstDayOfWeek}-${weeklyViewDays}-${weekHourDisplay}-${slotWindow.slotMinTime}-${slotWindow.slotMaxTime}-${slotDuration}`}
        ref={calendarRef}
        plugins={[timeGridPlugin, dayGridPlugin, multiMonthPlugin, interactionPlugin]}
        initialView={calendarView}
        headerToolbar={
          calendarView === 'rollingWeek'
            ? { left: 'prevDay', center: 'title', right: 'nextDay' }
            : { left: 'prev', center: 'title', right: 'next' }
        }
        customButtons={calendarView === 'rollingWeek' ? weekNavButtons : undefined}
        buttonText={{
          today: 'Today',
          month: 'Month',
        }}
        views={{
          rollingWeek: {
            type: 'timeGrid',
            duration: { days: Math.min(14, Math.max(1, weeklyViewDays)) },
            buttonText: 'Rolling week',
            dayHeaders: true,
          },
          dayGridMonth: {
            buttonText: 'Month',
          },
          multiMonthYear: {
            type: 'multiMonthYear',
            buttonText: 'Year',
          },
        }}
        initialDate={focusDate || today}
        firstDay={firstDayOfWeek}
        nowIndicator
        weekends={!hideWeekends}
        timeZone={tempTimeZone}
        allDaySlot
        slotMinTime={slotWindow.slotMinTime}
        slotMaxTime={slotWindow.slotMaxTime}
        slotDuration={slotDuration}
        expandRows={expandRows}
        height="100%"
        events={fcEvents}
        editable={!moveBusy}
        selectable
        selectMirror
        droppable
        drop={(info) => {
          const el = info.draggedEl as HTMLElement
          if (!el.dataset.taskId) return
          const { start, end } = taskBlockRange(info.date, info.allDay)
          onTaskDrop?.({ id: el.dataset.taskId, title: el.dataset.taskTitle ?? 'Task' }, start, end)
        }}
        dayMaxEvents={false}
        eventDisplay="block"
        eventTimeFormat={timeFormats.eventTimeFormat}
        slotLabelFormat={timeFormats.slotLabelFormat}
        eventClick={handleEventClick}
        select={handleSelect}
        eventDrop={handleMove}
        eventResize={handleMove}
        eventContent={renderWeekEventContent}
      />
    </div>
  )
}
