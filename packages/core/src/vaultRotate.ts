// Vault key rotation: re-seal the whole remote vault under a new passphrase or recovery key.
// Everything is read first and checked, then written once under the version precondition, so a
// failed rotation leaves the remote file exactly as it was.
import type { EventRecord } from './merge';
import type { EncryptedRecord } from './encryption';
import { createVault, openRecord, sealRecord, type VaultMeta } from './vault';
import { VAULT_FILE_VERSION, type VaultFile, type VaultTransport } from './vaultSync';

const CHECK_ID = '__vault_check__';

export interface VaultRotation {
  meta: VaultMeta;
  key: Uint8Array;
  /** Records sealed under the new key. Tombstones are kept so deletes still propagate. */
  records: EncryptedRecord[];
}

export class VaultRotationError extends Error {
  readonly code: 'NO_REMOTE_VAULT' | 'FOREIGN_RECORDS' | 'WRITE_CONFLICT';
  readonly count: number;

  constructor(message: string, code: 'NO_REMOTE_VAULT' | 'FOREIGN_RECORDS' | 'WRITE_CONFLICT', count = 0) {
    super(message);
    this.name = 'VaultRotationError';
    this.code = code;
    this.count = count;
  }
}

/**
 * Re-keys the remote vault. Refuses when any remote record does not open with `oldKey`: such a
 * record belongs to another vault, and re-sealing around it would strand it.
 */
export async function rotateVaultFile(
  transport: VaultTransport,
  oldKey: Uint8Array,
  newSecret: string,
): Promise<VaultRotation> {
  const remote = await transport.read();
  if (!remote.file) throw new VaultRotationError('No remote vault to rotate', 'NO_REMOTE_VAULT');

  const opened: EventRecord[] = [];
  let foreign = 0;
  for (const env of remote.file.records) {
    if (env.id === CHECK_ID) continue;
    try {
      opened.push(await openRecord(env, oldKey));
    } catch {
      foreign += 1;
    }
  }
  if (foreign > 0) {
    throw new VaultRotationError(`${foreign} remote record(s) belong to another vault`, 'FOREIGN_RECORDS', foreign);
  }

  const { meta, key } = await createVault(newSecret);
  const records: EncryptedRecord[] = [];
  for (const rec of opened) records.push(await sealRecord(rec, key));

  const file: VaultFile = { v: VAULT_FILE_VERSION, vault: meta, records };
  const written = await transport.write(file, remote.version);
  if (!written) {
    throw new VaultRotationError('The remote vault changed during rotation; nothing was rotated', 'WRITE_CONFLICT');
  }
  return { meta, key, records };
}
