/**
 * Incremental CalDAV read path. Each collection keeps its sync-token and the iCalendar body of every
 * member, so later syncs only fetch what changed. Pure apart from the injected `fetchImpl`.
 */
import { syncCalDavCollection, type CalDavChanges, type FetchLike } from './caldavClient.ts'

export interface CalDavMemberState {
  etag?: string
  ics: string
}

export interface CalDavCollectionState {
  syncToken?: string
  members: Record<string, CalDavMemberState>
}

/** Keyed by collection URL. */
export type CalDavSyncState = Record<string, CalDavCollectionState>

/** Fold one sync-collection response into a collection's stored state. */
export function applyCalDavChanges(
  prev: CalDavCollectionState | undefined,
  changes: CalDavChanges,
): CalDavCollectionState {
  const members = { ...(prev?.members ?? {}) }
  for (const url of changes.deleted) delete members[url]
  for (const c of changes.changed) members[c.url] = { etag: c.etag, ics: c.ics }
  return { syncToken: changes.syncToken ?? prev?.syncToken, members }
}

/** Sync-token rejected by the server (RFC 6578 `valid-sync-token` precondition, or a 403/409/410). */
function isStaleTokenError(e: unknown): boolean {
  return e instanceof Error && /failed: (403|409|410)\b/.test(e.message)
}

async function syncOne(
  fetchImpl: FetchLike,
  authorization: string,
  url: string,
  prev: CalDavCollectionState | undefined,
): Promise<CalDavCollectionState> {
  try {
    return applyCalDavChanges(prev, await syncCalDavCollection(fetchImpl, authorization, url, prev?.syncToken))
  } catch (e) {
    if (!prev?.syncToken || !isStaleTokenError(e)) throw e
    // Stale token: drop the cached members and do a full sync for this collection.
    return applyCalDavChanges(undefined, await syncCalDavCollection(fetchImpl, authorization, url))
  }
}

/**
 * Sync every collection and return the state to persist plus every member's iCalendar body.
 * Collections missing from `collectionUrls` (deleted on the server) are dropped from the state.
 */
export async function collectCalDavMembers(
  fetchImpl: FetchLike,
  authorization: string,
  collectionUrls: string[],
  state: CalDavSyncState,
): Promise<{ icsBlocks: string[]; state: CalDavSyncState }> {
  const next: CalDavSyncState = {}
  for (const url of collectionUrls) {
    next[url] = await syncOne(fetchImpl, authorization, url, state[url])
  }
  const icsBlocks = Object.values(next).flatMap((c) => Object.values(c.members).map((m) => m.ics))
  return { icsBlocks, state: next }
}
