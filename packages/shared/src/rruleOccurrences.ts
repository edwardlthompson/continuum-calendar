// Pure RRULE occurrence generator (calendar days only; no timezone or Date-local state).
// Callers convert returned days to instants with the event's wall-clock time (DST-safe).
import type { ByDayPart, ParsedRrule } from './rruleParse.ts'

/** Calendar day encoded as YYYYMMDD (month 1-based). */
export type Ymd = number

export interface CalDay {
  y: number
  /** 0-based month. */
  mo0: number
  d: number
}

const MAX_PERIODS = 100_000

export function toYmd(day: CalDay): Ymd {
  return day.y * 10000 + (day.mo0 + 1) * 100 + day.d
}

export function daysInMonth(y: number, mo0: number): number {
  return new Date(Date.UTC(y, mo0 + 1, 0)).getUTCDate()
}

export function dowOf(day: CalDay): number {
  return new Date(Date.UTC(day.y, day.mo0, day.d)).getUTCDay()
}

export function addDays(day: CalDay, n: number): CalDay {
  const t = new Date(Date.UTC(day.y, day.mo0, day.d + n))
  return { y: t.getUTCFullYear(), mo0: t.getUTCMonth(), d: t.getUTCDate() }
}

/** `ordinal` counts from the start (1 = first) or end (-1 = last) of the month. */
function ordinalMatches(d: number, dim: number, ord: number | undefined): boolean {
  if (ord === undefined) return true
  if (ord > 0) return Math.ceil(d / 7) === ord
  return Math.ceil((dim - d + 1) / 7) === -ord
}

/** Fills the RFC defaults that depend on DTSTART (BYDAY/BYMONTHDAY/BYMONTH when omitted). */
function withStartDefaults(rule: ParsedRrule, start: CalDay): ParsedRrule {
  const r: ParsedRrule = { ...rule, byDay: [...rule.byDay], byMonthDay: [...rule.byMonthDay], byMonth: [...rule.byMonth] }
  if (r.freq === 'WEEKLY' && r.byDay.length === 0) r.byDay = [{ dow: dowOf(start) }]
  if (r.freq === 'MONTHLY' && r.byDay.length === 0 && r.byMonthDay.length === 0) r.byMonthDay = [start.d]
  if (r.freq === 'YEARLY' && r.byDay.length === 0 && r.byMonthDay.length === 0) {
    r.byMonthDay = [start.d]
    if (r.byMonth.length === 0) r.byMonth = [start.mo0 + 1]
  }
  return r
}

function dayMatches(day: CalDay, r: ParsedRrule, useOrdinal: boolean): boolean {
  if (r.byMonth.length && !r.byMonth.includes(day.mo0 + 1)) return false
  const dim = daysInMonth(day.y, day.mo0)
  if (r.byDay.length) {
    const dow = dowOf(day)
    const ok = r.byDay.some((b: ByDayPart) => b.dow === dow && (!useOrdinal || ordinalMatches(day.d, dim, b.ord)))
    if (!ok) return false
  }
  if (r.byMonthDay.length) {
    const ok = r.byMonthDay.some(m => (m > 0 ? m === day.d : m === -(dim - day.d + 1)))
    if (!ok) return false
  }
  return true
}

/** BYSETPOS picks positions (1-based, negative from end) from one period's sorted candidates. */
function applySetPos(candidates: Ymd[], setPos: number[]): Ymd[] {
  if (setPos.length === 0) return candidates
  const picked = new Set<number>()
  for (const p of setPos) {
    const idx = p > 0 ? p - 1 : candidates.length + p
    if (idx >= 0 && idx < candidates.length) picked.add(idx)
  }
  return [...picked].sort((a, b) => a - b).map(i => candidates[i])
}

function monthCandidates(y: number, mo0: number, r: ParsedRrule): Ymd[] {
  const out: Ymd[] = []
  const dim = daysInMonth(y, mo0)
  for (let d = 1; d <= dim; d++) {
    const day = { y, mo0, d }
    if (dayMatches(day, r, true)) out.push(toYmd(day))
  }
  return out
}

/**
 * Expands a rule into calendar days in ascending order, starting at DTSTART and ending at
 * `capYmd` (inclusive) or UNTIL/COUNT, whichever comes first.
 */
export function expandRruleDays(start: CalDay, rule: ParsedRrule, capYmd: Ymd): Ymd[] {
  const r = withStartDefaults(rule, start)
  const startYmd = toYmd(start)
  const untilYmd = r.until ? Number(r.until.replace(/-/g, '')) : Number.POSITIVE_INFINITY
  const limit = Math.min(capYmd, untilYmd)
  const out: Ymd[] = []
  let total = 0

  /** Returns true when iteration must stop (past limit or COUNT reached). */
  const accept = (candidates: Ymd[]): boolean => {
    for (const ymd of applySetPos(candidates, r.bySetPos)) {
      if (ymd < startYmd) continue
      if (ymd > limit) return true
      total += 1
      out.push(ymd)
      if (r.count !== undefined && total >= r.count) return true
    }
    return false
  }

  if (r.freq === 'DAILY') {
    let cur = start
    for (let i = 0; i < MAX_PERIODS && toYmd(cur) <= limit; i++) {
      if (dayMatches(cur, r, false) && accept([toYmd(cur)])) break
      cur = addDays(cur, r.interval)
    }
  } else if (r.freq === 'WEEKLY') {
    const offset = (dowOf(start) - r.wkst + 7) % 7
    let weekStart = addDays(start, -offset)
    for (let i = 0; i < MAX_PERIODS && toYmd(weekStart) <= limit; i++) {
      const candidates: Ymd[] = []
      for (let k = 0; k < 7; k++) {
        const day = addDays(weekStart, k)
        if (dayMatches(day, r, false)) candidates.push(toYmd(day))
      }
      if (accept(candidates)) break
      weekStart = addDays(weekStart, 7 * r.interval)
    }
  } else if (r.freq === 'MONTHLY') {
    let y = start.y
    let mo0 = start.mo0
    for (let i = 0; i < MAX_PERIODS && toYmd({ y, mo0, d: 1 }) <= limit; i++) {
      const inMonth = r.byMonth.length === 0 || r.byMonth.includes(mo0 + 1)
      if (inMonth && accept(monthCandidates(y, mo0, r))) break
      const next = y * 12 + mo0 + r.interval
      y = Math.floor(next / 12)
      mo0 = next % 12
    }
  } else {
    const months = (r.byMonth.length ? [...r.byMonth] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      .map(m => m - 1)
      .sort((a, b) => a - b)
    let y = start.y
    for (let i = 0; i < MAX_PERIODS && toYmd({ y, mo0: 0, d: 1 }) <= limit; i++) {
      const candidates: Ymd[] = []
      for (const mo0 of months) candidates.push(...monthCandidates(y, mo0, r))
      if (accept(candidates)) break
      y += r.interval
    }
  }
  return out
}
