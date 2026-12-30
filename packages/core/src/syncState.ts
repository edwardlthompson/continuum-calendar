// Pure reconciliation for the encrypted sync path: turns a local snapshot into revisioned records,
// then merges local and remote records per id. No I/O.
import { mergeRecords, type EventPayload, type EventRecord } from './merge';

export interface LocalSnapshotItem {
  id: string;
  payload: EventPayload;
}

function samePayload(a: EventPayload, b: EventPayload): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Diffs the current local events against the last known local records.
 * - A changed or new event gets rev+1 and this device's id.
 * - An event that vanished gets a tombstone (deleted, rev+1) so the deletion propagates.
 * - Unchanged records and existing tombstones are kept as they are.
 */
export function applyLocalSnapshot(
  prev: EventRecord[],
  snapshot: LocalSnapshotItem[],
  deviceId: string,
  nowIso: string,
): EventRecord[] {
  const prevById = new Map(prev.map((r) => [r.id, r]));
  const seen = new Set<string>();
  const next: EventRecord[] = [];
  for (const item of snapshot) {
    seen.add(item.id);
    const before = prevById.get(item.id);
    if (before && !before.deleted && samePayload(before.payload, item.payload)) {
      next.push(before);
      continue;
    }
    next.push({
      id: item.id,
      rev: (before?.rev ?? 0) + 1,
      deviceId,
      updatedAt: nowIso,
      payload: item.payload,
    });
  }
  for (const before of prev) {
    if (seen.has(before.id)) continue;
    if (before.deleted) {
      next.push(before);
      continue;
    }
    next.push({
      id: before.id,
      rev: before.rev + 1,
      deviceId,
      deleted: true,
      deletedAt: nowIso,
      updatedAt: nowIso,
      payload: before.payload,
    });
  }
  return next;
}

export interface ReconcileResult {
  records: EventRecord[];
  /** Merged records whose two sides diverged at the same revision. Each carries `conflict`. */
  conflicts: EventRecord[];
}

/** Merges local and remote records per id using the LWW rules of `mergeRecords`. */
export function reconcileRecords(local: EventRecord[], remote: EventRecord[]): ReconcileResult {
  const localById = new Map(local.map((r) => [r.id, r]));
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const ids = new Set([...localById.keys(), ...remoteById.keys()]);
  const records: EventRecord[] = [];
  for (const id of ids) {
    const merged = mergeRecords(localById.get(id), remoteById.get(id));
    if (merged) records.push(merged);
  }
  return { records, conflicts: records.filter((r) => r.conflict) };
}
