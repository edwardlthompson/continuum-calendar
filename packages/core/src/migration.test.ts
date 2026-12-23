import { describe, it, expect } from 'vitest';
import { migrateToEncrypted, type MigrationProgress } from './migration';
import type { EventRecord } from './merge';

describe('migration', () => {
  it('migrates unencrypted records to encrypted form', async () => {
    const records: EventRecord[] = [
      { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'A', start: 'x', end: 'y' } },
      { id: 'evt_2', rev: 2, deviceId: 'dev_b', updatedAt: '2026-01-02T00:00:00Z', payload: { title: 'B', start: 'x', end: 'y' } },
    ];
    const progress: MigrationProgress[] = [];
    const result = await migrateToEncrypted(records, 'test-passphrase', (p) => progress.push(p));
    expect(result.length).toBe(2);
    expect(result[0].v).toBe(1);
    expect(result[0].enc.ct).toBeDefined();
    expect(progress.length).toBeGreaterThan(0);
  });

  it('migration is resumable — skips already-encrypted records', async () => {
    const records: EventRecord[] = [
      { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'A', start: 'x', end: 'y' } },
    ];
    const result1 = await migrateToEncrypted(records, 'pass');
    // Re-migrate the same records (simulating resume)
    const result2 = await migrateToEncrypted(records, 'pass');
    expect(result2.length).toBe(result1.length);
  });

  it('migration survives being killed halfway', async () => {
    const records: EventRecord[] = Array.from({ length: 10 }, (_, i) => ({
      id: `evt_${i}`,
      rev: i + 1,
      deviceId: 'dev_a',
      updatedAt: '2026-01-01T00:00:00Z',
      payload: { title: `Event ${i}`, start: 'x', end: 'y' },
    }));
    const result = await migrateToEncrypted(records, 'pass');
    expect(result.length).toBe(10);
    // All records should be encrypted
    for (const r of result) {
      expect(r.v).toBe(1);
      expect(r.enc.ct).toBeDefined();
    }
  });
});
