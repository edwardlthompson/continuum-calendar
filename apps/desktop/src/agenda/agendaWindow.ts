/** Infinite-scroll windowing for the agenda: how far past the base range is rendered. */

/** Days added each time the user nears the bottom of the agenda. */
export const AGENDA_LOAD_STEP_DAYS = 30

/** Hard cap so a runaway scroll cannot render decades of empty days. */
export const AGENDA_MAX_EXTRA_DAYS = 365 * 3

/** Distance from the bottom (px) at which the next window loads. */
export const AGENDA_LOAD_THRESHOLD_PX = 240

/** True when the scroll position is close enough to the bottom to extend the range. */
export function shouldExtendAgenda(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
  thresholdPx: number = AGENDA_LOAD_THRESHOLD_PX,
): boolean {
  if (scrollHeight <= 0 || clientHeight <= 0) return false
  return scrollHeight - (scrollTop + clientHeight) <= thresholdPx
}

/** Next count of extra days to render. Never exceeds the cap and never shrinks. */
export function nextExtraDays(current: number): number {
  return Math.min(AGENDA_MAX_EXTRA_DAYS, Math.max(0, current) + AGENDA_LOAD_STEP_DAYS)
}
