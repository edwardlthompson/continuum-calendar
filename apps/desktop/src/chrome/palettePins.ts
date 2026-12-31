/** Pinned command ids for the command palette. Pure helpers; storage is injected at the edge. */

export const PALETTE_PINS_KEY = 'cc-palette-pins'

/** Parse the stored JSON array. Anything malformed yields no pins. */
export function parsePalettePins(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return [...new Set(value.filter((v): v is string => typeof v === 'string' && v.length > 0))]
  } catch {
    return []
  }
}

/** Add the id when absent, remove it when present. Pin order is kept as pinned. */
export function togglePalettePin(pins: readonly string[], id: string): string[] {
  return pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id]
}

/** Pinned commands first (in pin order), then the rest in their original order. */
export function sortPinnedFirst<T extends { id: string }>(commands: readonly T[], pins: readonly string[]): T[] {
  const rank = new Map(pins.map((id, i) => [id, i]))
  const last = Number.MAX_SAFE_INTEGER
  return [...commands].sort((a, b) => (rank.get(a.id) ?? last) - (rank.get(b.id) ?? last))
}

/** Read pins from localStorage; missing storage or a blocked store yields no pins. */
export function readPalettePins(): string[] {
  try {
    return parsePalettePins(globalThis.localStorage?.getItem(PALETTE_PINS_KEY))
  } catch {
    return []
  }
}

/** Persist pins to localStorage; a blocked store is ignored (pins then last for this session only). */
export function writePalettePins(pins: readonly string[]): void {
  try {
    globalThis.localStorage?.setItem(PALETTE_PINS_KEY, JSON.stringify(pins))
  } catch {
    /* storage unavailable */
  }
}
