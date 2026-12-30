// Side-by-side time zone ruler math. Hour-to-hour mapping between a home zone and another zone for one day.
// Uses Intl for offsets; no imports.

/** UTC offset of `zone` at `instantMs`, in minutes. Null when the zone is unknown to Intl. */
export function zoneOffsetMinutes(zone: string, instantMs: number): number | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    const p: Record<string, number> = {}
    for (const part of fmt.formatToParts(new Date(instantMs))) {
      if (part.type !== 'literal') p[part.type] = Number(part.value)
    }
    const asUtc = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!)
    return Math.round((asUtc - Math.floor(instantMs / 1000) * 1000) / 60_000)
  } catch {
    return null
  }
}

export interface RulerRow {
  /** Hour on the home clock, 0–23. */
  homeHour: number
  /** The same instant on the other clock, 0–23. */
  otherHour: number
  /** -1, 0 or +1: whether the other clock is on the previous or next calendar day. */
  dayShift: -1 | 0 | 1
}

/**
 * Rows for each home hour on the given calendar day (`YYYY-MM-DD`, read in the home zone).
 * Returns null if either zone is unknown.
 */
export function timeZoneRuler(homeZone: string, otherZone: string, dateKey: string): RulerRow[] | null {
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return null
  const midnightUtc = Date.UTC(y, m - 1, d)
  const rows: RulerRow[] = []
  for (let h = 0; h < 24; h++) {
    // Instant = home-zone wall time (y-m-d h:00) → approximate with the home offset at that hour.
    const guess = midnightUtc + h * 3_600_000
    const homeOff = zoneOffsetMinutes(homeZone, guess)
    if (homeOff === null) return null
    const instant = guess - homeOff * 60_000
    const otherOff = zoneOffsetMinutes(otherZone, instant)
    if (otherOff === null) return null
    const otherMs = instant + otherOff * 60_000
    const otherDate = new Date(otherMs)
    const otherDay = Date.UTC(otherDate.getUTCFullYear(), otherDate.getUTCMonth(), otherDate.getUTCDate())
    const dayShift = Math.sign((otherDay - midnightUtc) / 86_400_000) as -1 | 0 | 1
    rows.push({ homeHour: h, otherHour: otherDate.getUTCHours(), dayShift })
  }
  return rows
}
