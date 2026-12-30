import type { AgendaDaySection } from '@continuum/shared'

/** Group consecutive day sections into weeks of `daysPerWeek` (the last week may be short). */
export function chunkDaysIntoWeeks(sections: AgendaDaySection[], daysPerWeek = 7): AgendaDaySection[][] {
  const size = Math.max(1, Math.floor(daysPerWeek))
  const weeks: AgendaDaySection[][] = []
  for (let i = 0; i < sections.length; i += size) weeks.push(sections.slice(i, i + size))
  return weeks
}

/** Events drawn per day cell on a weekly grid page before the rest collapse into "+N more". */
export const WEEK_CELL_MAX_EVENTS = 8

export interface WeekCellSummary<T> {
  shown: T[]
  hiddenCount: number
}

/** Split one day's events into the rows that fit a fixed-height grid cell and a hidden count. */
export function summarizeWeekCell<T>(events: readonly T[], maxShown: number = WEEK_CELL_MAX_EVENTS): WeekCellSummary<T> {
  const cap = Math.max(0, Math.floor(maxShown))
  const shown = events.slice(0, cap)
  return { shown: [...shown], hiddenCount: events.length - shown.length }
}
