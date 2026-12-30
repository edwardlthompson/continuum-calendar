// Side-by-side resolution for LWW conflicts produced by mergeRecords. Pure; no I/O.
import type { EventPayload, EventRecord } from './merge';

export type ConflictChoice = 'keep-current' | 'use-other';

/** Payload keys whose values differ between the two sides (sorted, union of keys). */
export function conflictFieldDiff(current: EventPayload, other: EventPayload): string[] {
  const keys = new Set([...Object.keys(current), ...Object.keys(other)]);
  return [...keys]
    .filter((k) => JSON.stringify(current[k]) !== JSON.stringify(other[k]))
    .sort();
}

/**
 * Applies the user's choice to a conflicted record. The result has no `conflict`
 * marker and a bumped rev so it wins against the stale remote copy on the next merge.
 * A record without a conflict is returned unchanged.
 */
export function resolveConflict(record: EventRecord, choice: ConflictChoice, resolverDeviceId: string, nowIso: string): EventRecord {
  if (!record.conflict) return record;
  const { conflict, ...rest } = record;
  const payload = choice === 'use-other' ? conflict.with : rest.payload;
  return {
    ...rest,
    payload,
    rev: Math.max(record.rev, conflict.rev) + 1,
    deviceId: resolverDeviceId,
    updatedAt: nowIso,
  };
}
