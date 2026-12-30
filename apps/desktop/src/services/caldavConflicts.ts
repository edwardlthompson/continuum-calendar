/**
 * Persistent store for CalDAV 412 precondition conflicts so local edits are not silently discarded
 * when the server holds a newer ETag. Users can choose "Keep server" or "Keep local (retry)".
 */
import type { CalDavWriteOp } from './caldavWriteQueue.ts'

export interface CalDavConflict {
  accountId: string
  eventId: string
  kind: 'put' | 'delete'
  url: string
  localIcs?: string
  title: string
  recordedAt: string
}

const CONFLICTS_KEY = 'continuum.caldav.conflicts.v1'

export function extractIcsSummary(ics?: string): string {
  if (!ics) return '(Deleted event)'
  const match = /^SUMMARY:(.*)$/m.exec(ics)
  return match?.[1]?.trim() || '(Untitled event)'
}

export function loadCalDavConflicts(): CalDavConflict[] {
  try {
    const raw = localStorage.getItem(CONFLICTS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as CalDavConflict[]) : []
  } catch {
    return []
  }
}

export function saveCalDavConflicts(list: CalDavConflict[]): void {
  if (list.length === 0) localStorage.removeItem(CONFLICTS_KEY)
  else localStorage.setItem(CONFLICTS_KEY, JSON.stringify(list))
}

export function recordCalDavConflict(accountId: string, op: CalDavWriteOp, nowIso = new Date().toISOString()): CalDavConflict[] {
  const current = loadCalDavConflicts().filter(
    (c) => !(c.accountId === accountId && c.eventId === op.eventId),
  )
  const entry: CalDavConflict = {
    accountId,
    eventId: op.eventId,
    kind: op.kind,
    url: op.url,
    localIcs: op.ics,
    title: op.kind === 'delete' ? `Delete: ${op.eventId}` : extractIcsSummary(op.ics),
    recordedAt: nowIso,
  }
  const next = [...current, entry]
  saveCalDavConflicts(next)
  return next
}

export function dismissCalDavConflict(accountId: string, eventId: string): CalDavConflict[] {
  const next = loadCalDavConflicts().filter(
    (c) => !(c.accountId === accountId && c.eventId === eventId),
  )
  saveCalDavConflicts(next)
  return next
}

/** Build a retry write op for "Keep local", attaching the latest server ETag so the server accepts it. */
export function buildKeepLocalOp(conflict: CalDavConflict, latestEtag?: string): CalDavWriteOp {
  return {
    kind: conflict.kind,
    eventId: conflict.eventId,
    url: conflict.url,
    ics: conflict.localIcs,
    etag: latestEtag,
  }
}
