/**
 * Per-account CalDAV sync state in localStorage. Kept apart from caldavSync so the write queue can
 * read etags without importing the pull path (which would form an import cycle).
 */
import type { CalDavSyncState } from './caldavCollect.ts'

const SYNC_STATE_PREFIX = 'continuum.caldav.sync.'

/** Per-account sync-tokens and member bodies. Lost state only costs a full re-sync. */
export function loadCalDavSyncState(accountId: string): CalDavSyncState {
  try {
    return JSON.parse(localStorage.getItem(SYNC_STATE_PREFIX + accountId) ?? '{}') as CalDavSyncState
  } catch {
    return {}
  }
}

export function saveCalDavSyncState(accountId: string, state: CalDavSyncState): void {
  try {
    localStorage.setItem(SYNC_STATE_PREFIX + accountId, JSON.stringify(state))
  } catch {
    // Quota exceeded: drop the cache so the next sync starts from a full pull, not from stale state.
    localStorage.removeItem(SYNC_STATE_PREFIX + accountId)
  }
}
