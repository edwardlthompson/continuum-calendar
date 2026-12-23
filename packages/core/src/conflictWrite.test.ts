import { describe, it, expect } from 'vitest';
import { conflictSafeWrite, type WriteResult } from './conflictWrite';
import type { EventRecord } from './merge';

describe('conflictSafeWrite', () => {
  it('succeeds on first attempt', async () => {
    const record: EventRecord = { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } };
    const result = await conflictSafeWrite('file_1', 'etag_1', record, async (_fileId, _etag, _rec) => ({ ok: true, status: 200, json: async () => ({}) }));
    expect(result.success).toBe(true);
    expect(result.retries).toBe(0);
  });

  it('retries on 412 and succeeds', async () => {
    let callCount = 0;
    const record: EventRecord = { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } };
    const result = await conflictSafeWrite('file_1', 'etag_1', record, async (_fileId, _etag, _rec) => {
      callCount++;
      if (callCount === 1) return { ok: false, status: 412, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({}) };
    });
    expect(result.success).toBe(true);
    expect(result.retries).toBe(1);
  });

  it('parks as conflict after 3 retries', async () => {
    const record: EventRecord = { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } };
    const result = await conflictSafeWrite('file_1', 'etag_1', record, async () => ({ ok: false, status: 412, json: async () => ({}) }));
    expect(result.success).toBe(false);
    expect(result.retries).toBe(3);
    expect(result.conflict).toBe(true);
  });
});
