import {
  addSavedFilter,
  parseSavedFilters,
  removeSavedFilter,
  serializeSavedFilters,
  type SavedFilter,
} from '@continuum/shared'

export const SAVED_FILTERS_KEY = 'continuum.savedFilters.v1'

export function loadSavedFilters(): SavedFilter[] {
  try {
    return parseSavedFilters(localStorage.getItem(SAVED_FILTERS_KEY))
  } catch {
    return []
  }
}

function persist(list: SavedFilter[]): SavedFilter[] {
  try {
    localStorage.setItem(SAVED_FILTERS_KEY, serializeSavedFilters(list))
  } catch {
    // Storage full or disabled: keep the in-memory list for this session.
  }
  return list
}

export function saveFilterView(list: SavedFilter[], query: string, nowIso = new Date().toISOString()): SavedFilter[] {
  return persist(addSavedFilter(list, query, nowIso))
}

export function removeFilterView(list: SavedFilter[], id: string): SavedFilter[] {
  return persist(removeSavedFilter(list, id))
}
