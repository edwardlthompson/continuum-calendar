/**
 * DOM virtualization for the agenda's day sections.
 *
 * Sections have variable heights (a day with 12 events is taller than an empty day), so the
 * window is computed from estimated heights. The rendered slice is bracketed by spacer padding
 * so the scrollbar keeps the full-range length and scroll positions stay stable.
 */

export interface AgendaVirtualRange {
  /** First rendered section index (inclusive). */
  start: number
  /** Last rendered section index (exclusive). */
  end: number
  /** Padding above the rendered slice, in px. */
  topPad: number
  /** Padding below the rendered slice, in px. */
  bottomPad: number
}

/** Gap between day sections (matches the list's `space-y-3`). */
const SECTION_GAP_PX = 12
/** Header line plus its bottom margin. */
const SECTION_HEADER_PX = 28

/** Estimated height of one day section given how many rows it renders. */
export function estimateSectionHeight(rowCount: number, rowPx: number): number {
  const rows = Math.max(1, Math.floor(rowCount))
  return SECTION_HEADER_PX + rows * rowPx + SECTION_GAP_PX
}

/**
 * Resolve per-section heights using DOM-measured values (including section gap) when available,
 * falling back to `estimateSectionHeight` for sections that have not yet mounted.
 */
export function resolveSectionHeights(
  dates: readonly string[],
  rowCounts: readonly number[],
  rowPx: number,
  measured: Readonly<Record<string, number>>,
): number[] {
  return dates.map((date, idx) => {
    const exact = measured[date]
    if (typeof exact === 'number' && Number.isFinite(exact) && exact > 0) {
      return Math.round(exact) + SECTION_GAP_PX
    }
    return estimateSectionHeight(rowCounts[idx] ?? 0, rowPx)
  })
}

/** Offset (px) of the top of section `index` within the full list. */
export function sectionOffset(heights: readonly number[], index: number): number {
  let sum = 0
  const stop = Math.min(Math.max(0, index), heights.length)
  for (let i = 0; i < stop; i++) sum += heights[i]
  return sum
}

/**
 * Sections to mount for the current scroll position. Sections that intersect the viewport,
 * extended by `overscanPx` on each side, are rendered; everything else is spacer.
 */
export function computeAgendaVirtualRange(
  heights: readonly number[],
  scrollTop: number,
  viewportPx: number,
  overscanPx = 600,
): AgendaVirtualRange {
  const count = heights.length
  if (count === 0) return { start: 0, end: 0, topPad: 0, bottomPad: 0 }

  const windowTop = Math.max(0, scrollTop - overscanPx)
  const windowBottom = Math.max(0, scrollTop) + Math.max(0, viewportPx) + overscanPx

  let start = 0
  let top = 0
  while (start < count - 1 && top + heights[start] <= windowTop) {
    top += heights[start]
    start++
  }

  let end = start
  let bottom = top
  while (end < count && bottom < windowBottom) {
    bottom += heights[end]
    end++
  }

  let total = bottom
  for (let i = end; i < count; i++) total += heights[i]
  const bottomPad = total - bottom

  return { start, end, topPad: top, bottomPad }
}

/** Index of the section whose date matches `dateKey`, or -1 when it is not in the list. */
export function sectionIndexForDate(dates: readonly string[], dateKey: string): number {
  return dates.indexOf(dateKey)
}
