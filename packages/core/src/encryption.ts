import type { EventRecord, EventPayload } from './merge';
import { deriveKey, encryptPayload, decryptPayload, generateSalt, type EncryptedEnvelope } from './crypto';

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
  };
}

export async function encryptRecord(record: EventRecord, passphrase: string): Promise<EncryptedRecord> {
  const salt = generateSalt();
  const key = await deriveKey(passphrase, salt);
  const payload: EventPayload = { ...record.payload };
  const encrypted = await encryptPayload(payload, key);
  return {
    v: 1,
    id: record.id,
    rev: record.rev,
    deviceId: record.deviceId,
    deleted: !!record.deleted,
    deletedAt: record.deletedAt,
    updatedAt: record.updatedAt,
    enc: {
      ...encrypted.enc,
      salt: btoa(String.fromCharCode(...salt)),
    },
  };
}

export async function decryptRecord(envelope: EncryptedRecord, passphrase: string): Promise<EventRecord> {
  const salt = Uint8Array.from(atob(envelope.enc.salt), c => c.charCodeAt(0));
  const key = await deriveKey(passphrase, salt);
  try {
    const payload = await decryptPayload(
      { v: 1, id: '', rev: 0, deviceId: '', deleted: false, enc: envelope.enc },
      key,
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
