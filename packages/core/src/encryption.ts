import type { EventRecord, EventPayload } from './merge';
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

export interface EncryptedRecord {
  v: 1;
  id: string;
  rev: number;
  deviceId: string;
  deleted: boolean;
  deletedAt?: string;
  updatedAt: string;
  enc: {
    kdf: 'PBKDF2-SHA256';
    iter: number;
    salt: string;
    nonce: string;
    ct: string;
    aad?: typeof ENVELOPE_AAD_VERSION;
  };
}

export async function encryptRecord(record: EventRecord, passphrase: string): Promise<EncryptedRecord> {
  const salt = generateSalt();
  const key = await deriveKey(passphrase, salt);
  const payload: EventPayload = { ...record.payload };
  const meta = { v: 1 as const, id: record.id, rev: record.rev, deviceId: record.deviceId, deleted: !!record.deleted };
  const encrypted = await encryptPayload(payload, key, buildEnvelopeAad(meta));
  return {
    ...meta,
    deletedAt: record.deletedAt,
    updatedAt: record.updatedAt,
    enc: {
      ...encrypted.enc,
      salt: bytesToBase64(salt),
    },
  };
}

export async function decryptRecord(envelope: EncryptedRecord, passphrase: string): Promise<EventRecord> {
  const salt = base64ToBytes(envelope.enc.salt);
  const key = await deriveKey(passphrase, salt);
  // Legacy envelopes (no `aad` marker) were encrypted without AAD and must still decrypt.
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
  try {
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
  } catch {
    throw new Error('Invalid passphrase');
  }
}
