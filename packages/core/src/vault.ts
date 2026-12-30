// Vault key for the encrypted sync path. One PBKDF2 derivation per unlock gives a 256-bit key,
// and every record is then sealed with AES-GCM under that key. Per-record PBKDF2 (encryptRecord)
// would cost ~600k iterations per event, which is far too slow for a whole calendar.
import type { EventRecord } from './merge';
import type { EncryptedRecord } from './encryption';
import {
  ENVELOPE_AAD_VERSION,
  base64ToBytes,
  buildEnvelopeAad,
  bytesToBase64,
  decryptPayload,
  deriveKey,
  encryptPayload,
  generateSalt,
} from './crypto';

/** Public vault metadata. Safe to store in the clear: the salt is not secret, and `check` only opens with the key. */
export interface VaultMeta {
  v: 1;
  salt: string;
  check: EncryptedRecord;
}

const CHECK_ID = '__vault_check__';

/** Sealed envelopes use an empty per-record salt: the vault key is shared, so the salt lives in VaultMeta. */
export async function sealRecord(record: EventRecord, key: Uint8Array): Promise<EncryptedRecord> {
  const meta = { v: 1 as const, id: record.id, rev: record.rev, deviceId: record.deviceId, deleted: !!record.deleted };
  const encrypted = await encryptPayload({ ...record.payload }, key, buildEnvelopeAad(meta));
  return {
    ...meta,
    deletedAt: record.deletedAt,
    updatedAt: record.updatedAt,
    enc: { ...encrypted.enc, salt: '' },
  };
}

export async function openRecord(envelope: EncryptedRecord, key: Uint8Array): Promise<EventRecord> {
  const aad =
    envelope.enc.aad === ENVELOPE_AAD_VERSION
      ? buildEnvelopeAad({
          v: 1,
          id: envelope.id,
          rev: envelope.rev,
          deviceId: envelope.deviceId,
          deleted: !!envelope.deleted,
        })
      : undefined;
  const payload = await decryptPayload(
    { v: 1, id: '', rev: 0, deviceId: '', deleted: false, enc: envelope.enc },
    key,
    aad,
  );
  return {
    id: envelope.id,
    rev: envelope.rev,
    deviceId: envelope.deviceId,
    deleted: envelope.deleted ? true : undefined,
    deletedAt: envelope.deletedAt,
    updatedAt: envelope.updatedAt,
    payload,
  };
}

const CHECK_RECORD: EventRecord = {
  id: CHECK_ID,
  rev: 0,
  deviceId: '',
  updatedAt: '',
  payload: { title: 'continuum-vault', start: '', end: '' },
};

/** Creates a vault for `secret` (passphrase or recovery key) and returns its metadata and key. */
export async function createVault(secret: string): Promise<{ meta: VaultMeta; key: Uint8Array }> {
  const salt = generateSalt();
  const key = await deriveKey(secret, salt);
  const check = await sealRecord(CHECK_RECORD, key);
  return { meta: { v: 1, salt: bytesToBase64(salt), check }, key };
}

/** Returns the key when `secret` opens the vault, otherwise null (wrong secret is not an exception). */
export async function unlockVault(secret: string, meta: VaultMeta): Promise<Uint8Array | null> {
  const key = await deriveKey(secret, base64ToBytes(meta.salt));
  try {
    const record = await openRecord(meta.check, key);
    return record.id === CHECK_ID ? key : null;
  } catch {
    return null;
  }
}
