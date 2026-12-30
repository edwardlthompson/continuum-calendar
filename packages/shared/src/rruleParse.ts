// Pure RFC 5545 RRULE parser for the subset Continuum expands (no imports: runs under node --test).

export type RruleFreq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export interface ByDayPart {
  /** Ordinal within the month/year (e.g. 2 for "2MO", -1 for "-1FR"); undefined = every such weekday. */
  ord?: number
  /** 0 = Sunday … 6 = Saturday. */
  dow: number
}

export interface ParsedRrule {
  freq: RruleFreq
  interval: number
  count?: number
  /** Inclusive end date as YYYY-MM-DD. */
  until?: string
  byDay: ByDayPart[]
  byMonthDay: number[]
  byMonth: number[]
  bySetPos: number[]
  /** Week start (0 = Sunday … 6 = Saturday). RFC default is Monday. */
  wkst: number
}

const DOW_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const
const FREQS: readonly string[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']

function intList(raw: string | undefined, min: number, max: number): number[] {
  if (!raw) return []
  return raw
    .split(',')
    .map(Number)
    .filter(n => Number.isInteger(n) && n !== 0 && n >= min && n <= max)
}

function parseByDay(raw: string | undefined): ByDayPart[] {
  if (!raw) return []
  const out: ByDayPart[] = []
  for (const token of raw.split(',')) {
    const m = token.match(/^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/)
    if (!m) continue
    const ord = m[1] === undefined ? undefined : Number(m[1])
    if (ord !== undefined && (ord === 0 || Math.abs(ord) > 53)) continue
    out.push({ ord, dow: DOW_CODES.indexOf(m[2] as (typeof DOW_CODES)[number]) })
  }
  return out
}

function parseUntil(raw: string | undefined): string | undefined {
  const m = raw?.match(/^(\d{4})(\d{2})(\d{2})/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined
}

/** Parses the first RRULE in the list that has a valid FREQ. Returns null when none does. */
export function parseRrule(rules?: string[]): ParsedRrule | null {
  for (const raw of rules ?? []) {
    const parts = new Map<string, string>()
    for (const seg of raw.trim().replace(/^RRULE:/i, '').toUpperCase().split(';')) {
      const eq = seg.indexOf('=')
      if (eq > 0) parts.set(seg.slice(0, eq), seg.slice(eq + 1))
    }
    const freq = parts.get('FREQ')
    if (!freq || !FREQS.includes(freq)) continue
    const interval = Number(parts.get('INTERVAL'))
    const count = Number(parts.get('COUNT'))
    const wkst = DOW_CODES.indexOf((parts.get('WKST') ?? 'MO') as (typeof DOW_CODES)[number])
    return {
      freq: freq as RruleFreq,
      interval: Number.isInteger(interval) && interval >= 1 ? interval : 1,
      count: Number.isInteger(count) && count >= 1 ? count : undefined,
      until: parseUntil(parts.get('UNTIL')),
      byDay: parseByDay(parts.get('BYDAY')),
      byMonthDay: intList(parts.get('BYMONTHDAY'), -31, 31),
      byMonth: intList(parts.get('BYMONTH'), 1, 12),
      bySetPos: intList(parts.get('BYSETPOS'), -366, 366),
      wkst: wkst >= 0 ? wkst : 1,
    }
  }
  return null
}
