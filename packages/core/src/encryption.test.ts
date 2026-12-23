import { describe, it, expect } from 'vitest';
import { encryptRecord, decryptRecord, type EncryptedRecord } from './encryption';
import type { EventRecord } from './merge';

describe('encryption', () => {
  it('encrypts and decrypts a full EventRecord', async () => {
    const passphrase = 'test-passphrase';
    const record: EventRecord = {
      id: 'evt_123',
      rev: 5,
      deviceId: 'dev_a',
      updatedAt: '2026-06-15T12:00:00Z',
      payload: { title: 'Meeting', start: '2026-06-15T14:00:00Z', end: '2026-06-15T15:00:00Z' },
    };
    const encrypted = await encryptRecord(record, passphrase);
    expect(encrypted.v).toBe(1);
    expect(encrypted.id).toBe('evt_123');
    expect(encrypted.rev).toBe(5);
    expect(encrypted.deleted).toBe(false);
    expect(encrypted.enc.kdf).toBe('PBKDF2-SHA256');
    expect(encrypted.enc.iter).toBe(600000);

    const decrypted = await decryptRecord(encrypted, passphrase);
    expect(decrypted).toEqual(record);
  });

  it('wrong passphrase fails with clear error', async () => {
    const record: EventRecord = {
      id: 'evt_x',
      rev: 1,
      deviceId: 'dev_a',
      updatedAt: '2026-01-01T00:00:00Z',
      payload: { title: 'Secret', start: 'x', end: 'y' },
    };
    const encrypted = await encryptRecord(record, 'correct');
    await expect(decryptRecord(encrypted, 'wrong')).rejects.toThrow('Invalid passphrase');
  });

  it('tombstone record encrypts correctly', async () => {
    const record: EventRecord = {
      id: 'evt_del',
      rev: 3,
      deviceId: 'dev_b',
      deleted: true,
      deletedAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      payload: { title: 'Deleted', start: 'x', end: 'y' },
    };
    const encrypted = await encryptRecord(record, 'pass');
    expect(encrypted.deleted).toBe(true);
    const decrypted = await decryptRecord(encrypted, 'pass');
    expect(decrypted.deleted).toBe(true);
    expect(decrypted.deletedAt).toBe('2026-12-01T00:00:00Z');
  });
});
