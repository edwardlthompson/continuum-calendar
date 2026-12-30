/**
 * Pomodoro-style focus timer tied to an event block.
 * Pure: no timers or DOM. The UI feeds elapsed time in.
 */

export type FocusSegmentKind = 'work' | 'break'

export interface FocusSegment {
  kind: FocusSegmentKind
  /** Offset from the block start, ms. */
  startMs: number
  /** Offset from the block start, ms (exclusive). */
  endMs: number
}

export interface FocusPlanOptions {
  workMinutes?: number
  breakMinutes?: number
}

export const FOCUS_DEFAULT_WORK_MINUTES = 25
export const FOCUS_DEFAULT_BREAK_MINUTES = 5

const MIN = 60_000

/**
 * Split a block of `blockMs` into alternating work/break segments.
 * The last segment is clipped to the block end, so the plan never runs past it.
 * Returns [] for a non-positive block.
 */
export function planFocusSegments(blockMs: number, opts: FocusPlanOptions = {}): FocusSegment[] {
  const work = Math.max(1, opts.workMinutes ?? FOCUS_DEFAULT_WORK_MINUTES) * MIN
  const rest = Math.max(0, opts.breakMinutes ?? FOCUS_DEFAULT_BREAK_MINUTES) * MIN
  if (!(blockMs > 0)) return []
  const out: FocusSegment[] = []
  let cursor = 0
  let kind: FocusSegmentKind = 'work'
  while (cursor < blockMs) {
    const len = kind === 'work' ? work : rest
    if (len === 0) {
      // A zero-length break means work runs straight on; skip the break.
      kind = 'work'
      continue
    }
    const endMs = Math.min(blockMs, cursor + len)
    out.push({ kind, startMs: cursor, endMs })
    cursor = endMs
    kind = kind === 'work' ? 'break' : 'work'
  }
  return out
}

export interface FocusPhase {
  /** Index into the plan, or -1 when the block is finished. */
  index: number
  kind: FocusSegmentKind | null
  /** Time left in the current segment, ms. */
  remainingMs: number
  done: boolean
}

/** Phase at a given elapsed time (ms since the block started, pauses excluded). */
export function focusPhaseAt(plan: FocusSegment[], elapsedMs: number): FocusPhase {
  const total = plan.length ? plan[plan.length - 1].endMs : 0
  const e = Math.max(0, elapsedMs)
  if (plan.length === 0 || e >= total) {
    return { index: -1, kind: null, remainingMs: 0, done: true }
  }
  const index = plan.findIndex((s) => e < s.endMs)
  const seg = plan[index]
  return { index, kind: seg.kind, remainingMs: seg.endMs - e, done: false }
}

/**
 * Add the wall-clock time since the last tick to the elapsed counter, but only while running.
 * Clamped to `capMs` so a suspended laptop does not jump the plan forward.
 */
export function advanceElapsed(
  elapsedMs: number,
  lastTickMs: number,
  nowMs: number,
  running: boolean,
  capMs = 5 * MIN,
): number {
  if (!running || nowMs <= lastTickMs) return elapsedMs
  return elapsedMs + Math.min(nowMs - lastTickMs, capMs)
}

/** `mm:ss` display for a remaining duration. */
export function formatFocusRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Block length from ISO start/end. Returns 0 for all-day or invalid ranges. */
export function blockDurationMs(startIso: string, endIso: string, allDay = false): number {
  if (allDay) return 0
  const s = Date.parse(startIso)
  const e = Date.parse(endIso)
  if (Number.isNaN(s) || Number.isNaN(e)) return 0
  return Math.max(0, e - s)
}

/**
 * Alert text for a segment boundary, or null when the phase did not change.
 * Used to notify the user when a work or break segment ends.
 */
export function focusTransitionLabel(prev: FocusPhase, next: FocusPhase): string | null {
  if (prev.done === next.done && prev.index === next.index) return null
  if (next.done) return 'Focus block finished'
  return next.kind === 'break' ? 'Time for a break' : 'Break is over, back to focus'
}
