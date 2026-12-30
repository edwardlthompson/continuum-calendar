// Saved search views for the event list (pure; no imports). A saved view is just a stored search query.

export interface SavedFilter {
  /** Normalized query (trimmed, lower-case); doubles as the stable id so there is no randomness here. */
  id: string
  /** Query as the user typed it, shown on the chip and reapplied to the search box. */
  query: string
  createdAt: string
}

export const MAX_SAVED_FILTERS = 12
export const MAX_SAVED_FILTER_QUERY = 120

export function savedFilterId(query: string): string {
  return query.trim().toLowerCase()
}

/** Parses stored views, dropping malformed entries, duplicates and anything over the cap. */
export function parseSavedFilters(raw: string | null | undefined): SavedFilter[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const out: SavedFilter[] = []
  const seen = new Set<string>()
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const query = typeof o.query === 'string' ? o.query.trim().slice(0, MAX_SAVED_FILTER_QUERY) : ''
    if (!query) continue
    const id = savedFilterId(query)
    if (seen.has(id)) continue
    seen.add(id)
    const createdAt = typeof o.createdAt === 'string' && !Number.isNaN(Date.parse(o.createdAt)) ? o.createdAt : new Date(0).toISOString()
    out.push({ id, query, createdAt })
    if (out.length >= MAX_SAVED_FILTERS) break
  }
  return out
}

export function serializeSavedFilters(list: SavedFilter[]): string {
  return JSON.stringify(list.slice(0, MAX_SAVED_FILTERS))
}

/**
 * Adds a view at the front. Blank queries and existing queries (case-insensitive) leave the list unchanged;
 * at the cap the oldest view is dropped.
 */
export function addSavedFilter(list: SavedFilter[], query: string, nowIso: string): SavedFilter[] {
  const trimmed = query.trim().slice(0, MAX_SAVED_FILTER_QUERY)
  if (!trimmed) return list
  const id = savedFilterId(trimmed)
  if (list.some(f => f.id === id)) return list
  return [{ id, query: trimmed, createdAt: nowIso }, ...list].slice(0, MAX_SAVED_FILTERS)
}

export function removeSavedFilter(list: SavedFilter[], id: string): SavedFilter[] {
  const key = savedFilterId(id)
  return list.filter(f => f.id !== key)
}
