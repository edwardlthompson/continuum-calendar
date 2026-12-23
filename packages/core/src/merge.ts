// Stub — will be implemented to pass tests
export interface EventRecord {
  id: string;
  rev: number;
  deviceId: string;
  deleted?: boolean;
  deletedAt?: string;
  updatedAt: string;
  payload: EventPayload;
  conflict?: { with: EventPayload; rev: number };
}

export interface EventPayload {
  title: string;
  start: string;
  end: string;
  [key: string]: unknown;
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function mergeRecords(local?: EventRecord, remote?: EventRecord): EventRecord | undefined {
  if (!local) return remote;
  if (!remote) return local;
  if (remote.rev !== local.rev) return remote.rev > local.rev ? remote : local;
  if (deepEqual(local.payload, remote.payload)) return local;
  const winner = remote.deviceId > local.deviceId ? remote : local;
  const loser = winner === remote ? local : remote;
  return { ...winner, conflict: { with: loser.payload, rev: loser.rev } };
}
