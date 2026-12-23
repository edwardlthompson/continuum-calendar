import { describe, it, expect } from 'vitest';
import { SyncLog } from './log';

describe('SyncLog', () => {
  it('stores entries in order', () => {
    const log = new SyncLog();
    log.add({ direction: 'push', eventId: 'evt_1', action: 'create', outcome: 'ok', retryCount: 0 });
    log.add({ direction: 'pull', eventId: 'evt_2', action: 'merge', outcome: 'ok', retryCount: 0 });
    const entries = log.getEntries();
    expect(entries.length).toBe(2);
    expect(entries[0].eventId).toBe('evt_1');
    expect(entries[1].eventId).toBe('evt_2');
  });

  it('caps at 500 entries (ring buffer)', () => {
    const log = new SyncLog();
    for (let i = 0; i < 600; i++) {
      log.add({ direction: 'push', eventId: `evt_${i}`, action: 'sync', outcome: 'ok', retryCount: 0 });
    }
    expect(log.getEntries().length).toBe(500);
    // oldest entries dropped
    expect(log.getEntries()[0].eventId).toBe('evt_100');
  });

  it('includes timestamp automatically', () => {
    const log = new SyncLog();
    log.add({ direction: 'pull', eventId: 'evt_x', action: 'fetch', outcome: 'ok', retryCount: 0 });
    const entry = log.getEntries()[0];
    expect(entry.timestamp).toBeDefined();
    expect(new Date(entry.timestamp).getTime()).toBeGreaterThan(0);
  });
});
