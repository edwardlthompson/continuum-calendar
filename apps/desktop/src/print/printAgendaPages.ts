import type { AgendaDaySection, CalendarEvent } from '@continuum/shared'

/** One printed day block. A day split across pages repeats its header with `continued: true`. */
export interface PrintAgendaRow {
  date: string
  events: CalendarEvent[]
  isEmpty: boolean
  continued: boolean
}

export type PrintAgendaPage = PrintAgendaRow[]

/** Minimum budget: a day header plus one event row, plus one spare row. */
const MIN_ROWS_PER_PAGE = 3

/**
 * Split agenda day sections into printed pages of `rowsPerPage` rows.
 * A day header costs one row; an empty day costs header + "open" row (2);
 * a day with events costs header + one row per event. Days are kept whole when
 * they fit on a fresh page, otherwise they split with the header always
 * sitting next to at least one event.
 */
export function paginateAgendaSections(
  sections: AgendaDaySection[],
  rowsPerPage: number,
): PrintAgendaPage[] {
  const budget = Math.max(MIN_ROWS_PER_PAGE, Math.floor(rowsPerPage))
  const pages: PrintAgendaPage[] = []
  let page: PrintAgendaPage = []
  let used = 0

  const newPage = () => {
    if (page.length > 0) pages.push(page)
    page = []
    used = 0
  }

  for (const section of sections) {
    const n = section.events.length

    if (n === 0) {
      if (used + 2 > budget) newPage()
      page.push({ date: section.date, events: [], isEmpty: true, continued: false })
      used += 2
      continue
    }

    // Move a whole day to a fresh page rather than splitting it, when it fits there.
    if (used > 0 && used + 1 + n > budget && 1 + n <= budget) newPage()

    let next = 0
    let continued = false
    while (next < n) {
      if (used + 2 > budget) newPage()
      const space = budget - used - 1
      const take = Math.min(space, n - next)
      page.push({
        date: section.date,
        events: section.events.slice(next, next + take),
        isEmpty: false,
        continued,
      })
      used += 1 + take
      next += take
      continued = true
    }
  }

  newPage()
  return pages
}
