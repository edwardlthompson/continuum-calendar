// Extra comparison time zones shown as rulers in Rolling Week. Pure; no imports.

export const MAX_EXTRA_TIME_ZONES = 4

/** True when the runtime knows the IANA zone name (e.g. `Europe/Paris`). */
export function isKnownTimeZone(zone: string): boolean {
  if (!zone) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/**
 * Keeps valid, unique zones in order, drops the home zone and anything unknown,
 * and caps the list. Invalid input → empty list.
 */
export function normalizeExtraTimeZones(value: unknown, homeZone?: string): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const zone = item.trim()
    if (!zone || zone === homeZone || out.includes(zone) || !isKnownTimeZone(zone)) continue
    out.push(zone)
    if (out.length >= MAX_EXTRA_TIME_ZONES) break
  }
  return out
}

/** Splits a user-typed list (commas or new lines) into candidate zone names. */
export function parseExtraTimeZoneInput(text: string): { zones: string[]; rejected: string[] } {
  const parts = text
    .split(/[,\n]/)
    .map((p) => p.trim())
    .filter(Boolean)
  const zones = normalizeExtraTimeZones(parts)
  const rejected = parts.filter((p) => !isKnownTimeZone(p))
  return { zones, rejected }
}

/**
 * Zones to draw as rulers: the temporary zone first (if any), then saved extras.
 * Drops the home zone, `local`, and duplicates.
 */
export function rulerZoneList(homeZone: string, tempZone: string, extraZones: readonly string[]): string[] {
  const candidates = [tempZone !== 'local' ? tempZone : '', ...extraZones]
  const out: string[] = []
  for (const zone of candidates) {
    if (!zone || zone === homeZone || out.includes(zone)) continue
    out.push(zone)
  }
  return out
}
