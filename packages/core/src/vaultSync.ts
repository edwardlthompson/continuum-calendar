// One encrypted sync round: read the remote vault file, reconcile with local records, write back.
// Transport-agnostic: the caller supplies read/write (Drive appData in the desktop app).
import type { EventRecord } from './merge';
import type { EncryptedRecord } from './encryption';
import type { VaultMeta } from './vault';
import { openRecord, sealRecord } from './vault';
import { applyLocalSnapshot, reconcileRecords, type LocalSnapshotItem } from './syncState';

export const VAULT_FILE_VERSION = 1 as const;

/** The single remote file. The vault meta rides along so a new device can unlock with the same secret. */
export interface VaultFile {
  v: typeof VAULT_FILE_VERSION;
  vault: VaultMeta;
  records: EncryptedRecord[];
}

export interface VaultRemote {
  /** Opaque concurrency token (ETag). Null when the file does not exist yet. */
  version: string | null;
  file: VaultFile | null;
}

export interface VaultTransport {
  read(): Promise<VaultRemote>;
  /** Resolves false when the remote version changed since `read` (someone else wrote first). */
  write(file: VaultFile, version: string | null): Promise<boolean>;
}

export interface VaultSyncInput {
  transport: VaultTransport;
  key: Uint8Array;
  meta: VaultMeta;
  deviceId: string;
  nowIso: string;
  /** Current local events, as payloads keyed by id. */
  snapshot: LocalSnapshotItem[];
  /** This device's last sealed records (includes tombstones). */
  localSealed: EncryptedRecord[];
}

export interface VaultSyncResult {
  records: EventRecord[];
  conflicts: EventRecord[];
  localSealed: EncryptedRecord[];
  /** Remote envelopes that did not open with this key. They are carried through unchanged. */
  foreignCount: number;
}

const MAX_ATTEMPTS = 3;

async function openAll(envelopes: EncryptedRecord[], key: Uint8Array): Promise<{ records: EventRecord[]; failed: EncryptedRecord[] }> {
  const records: EventRecord[] = [];
  const failed: EncryptedRecord[] = [];
  for (const env of envelopes) {
    try {
      records.push(await openRecord(env, key));
    } catch {
      failed.push(env);
    }
  }
  return { records, failed };
}

/**
 * Runs one sync round. Records this key cannot open are never dropped from the remote file,
 * so a sync from one vault cannot erase data that belongs to another.
 */
export async function syncVault(input: VaultSyncInput): Promise<VaultSyncResult> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const remote = await input.transport.read();
    const remoteOpen = await openAll(remote.file?.records ?? [], input.key);
    const localOpen = await openAll(input.localSealed, input.key);
    const next = applyLocalSnapshot(localOpen.records, input.snapshot, input.deviceId, input.nowIso);
    const { records, conflicts } = reconcileRecords(next, remoteOpen.records);

    const sealed: EncryptedRecord[] = [];
    for (const record of records) sealed.push(await sealRecord(record, input.key));
    const merged = new Set(records.map((r) => r.id));
    const file: VaultFile = {
      v: VAULT_FILE_VERSION,
      vault: input.meta,
      records: [...sealed, ...remoteOpen.failed.filter((env) => !merged.has(env.id))],
    };
    if (await input.transport.write(file, remote.version)) {
      return { records, conflicts, localSealed: sealed, foreignCount: remoteOpen.failed.length };
    }
  }
  throw new Error('VAULT_WRITE_CONFLICT');
}
