/**
 * Outbound CalDAV writes. Each local create/edit/delete becomes one op keyed by the event UID; a
 * later op for the same UID replaces the earlier one and keeps its base ETag. Flush runs in order
 * and stops at the first network or server error so nothing is sent out of sequence.
 */
import { CalDavPreconditionError, deleteCalDavObject, putCalDavObject, type FetchLike } from './caldavClient.ts'
import { recordCalDavConflict } from './caldavConflicts.ts'

export interface CalDavWriteOp {
  kind: 'put' | 'delete'
  /** Event UID (the local event id for CalDAV-backed events). */
  eventId: string
  /** Object URL on the server. */
  url: string
  /** iCalendar body for `put`. */
  ics?: string
  /** Base ETag from the last server copy; undefined means the object is new (If-None-Match: *). */
  etag?: string
}

export interface CalDavFlushResult {
  pushed: number
  /** UIDs whose server copy changed since the last read. The local edit was dropped; the server copy wins. */
  conflicts: string[]
  pending: number
  error?: string
}

const QUEUE_PREFIX = 'continuum.caldav.write.'

export function loadCalDavWriteQueue(accountId: string): CalDavWriteOp[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_PREFIX + accountId) ?? '[]') as CalDavWriteOp[]
  } catch {
    return []
  }
}

export function saveCalDavWriteQueue(accountId: string, ops: CalDavWriteOp[]): void {
  if (ops.length === 0) localStorage.removeItem(QUEUE_PREFIX + accountId)
  else localStorage.setItem(QUEUE_PREFIX + accountId, JSON.stringify(ops))
}

/** Pure: fold one op into the queue. Coalesces by UID and keeps the base ETag of the op it replaces. */
export function enqueueCalDavOp(queue: CalDavWriteOp[], op: CalDavWriteOp): CalDavWriteOp[] {
  const prior = queue.find((q) => q.eventId === op.eventId)
  const rest = queue.filter((q) => q.eventId !== op.eventId)
  // A create that never left the device, then deleted: nothing exists on the server, so send nothing.
  if (op.kind === 'delete' && prior?.kind === 'put' && prior.etag === undefined) return rest
  const etag = prior ? prior.etag : op.etag
  return [...rest, { ...op, etag }]
}

/** Send queued ops in order. Returns what was pushed, what conflicted, and what is still pending. */
export async function flushCalDavWrites(
  fetchImpl: FetchLike,
  authorization: string,
  accountId: string,
): Promise<CalDavFlushResult> {
  const queue = loadCalDavWriteQueue(accountId)
  const remaining: CalDavWriteOp[] = []
  const conflicts: string[] = []
  let pushed = 0
  let error: string | undefined
  for (const op of queue) {
    if (error) {
      remaining.push(op)
      continue
    }
    try {
      if (op.kind === 'put') await putCalDavObject(fetchImpl, authorization, op.url, op.ics ?? '', op.etag)
      else await deleteCalDavObject(fetchImpl, authorization, op.url, op.etag)
      pushed += 1
    } catch (e) {
      if (e instanceof CalDavPreconditionError) {
        conflicts.push(op.eventId)
        recordCalDavConflict(accountId, op)
      } else {
        error = e instanceof Error ? e.message : String(e)
        remaining.push(op)
      }
    }
  }
  saveCalDavWriteQueue(accountId, remaining)
  return { pushed, conflicts, pending: remaining.length, error }
}
