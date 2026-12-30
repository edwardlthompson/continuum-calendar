import type { CalendarEvent, CalendarListEntry, WeekHourDisplay } from '@continuum/shared'
import type { GridMoveArg } from '../grid/gridMove'

export interface RollingWeekViewProps {
  events: CalendarEvent[]
  calendars?: CalendarListEntry[]
  rollingWeekFromToday?: boolean
  redactTitles?: boolean
  use24HourFormat?: boolean
  firstDayOfWeek?: number
  weeklyViewDays?: number
  conflictIds?: Set<string>
  /** Used only for initial scroll focus in scroll mode (not slot clipping). */
  workingHours?: { start?: string; end?: string }
  weekHourDisplay?: WeekHourDisplay
  /** Extra comparison zones from Settings; each gets a ruler above the grid. */
  extraTimeZones?: string[]
  moveBusy?: boolean
  onSelectEvent?: (event: CalendarEvent) => void
  onSelectSlot?: (start: Date, end: Date) => void
  /** A Google Task was dropped on the grid; the caller opens the editor with this time block. */
  onTaskDrop?: (task: { id: string; title: string }, start: Date, end: Date) => void
  onMoveEvent?: (event: CalendarEvent, arg: GridMoveArg, revert: () => void) => void
  calendarView?: 'rollingWeek' | 'dayGridMonth' | 'multiMonthYear'
  focusDate?: string
  focusSeq?: number
  focusScrollTime?: string
  /** Shift the rolling week by ±1 day (arrows beside the date-range title). */
  onShiftDays?: (deltaDays: number) => void
}
