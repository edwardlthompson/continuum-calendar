import { describe, it, expect } from 'vitest';
import { splitEvents, migrateToPerEvent, eventFilePath } from './eventStore';
import type { EventRecord } from './merge';

describe('eventStore', () => {
  it('splits a monolithic blob into per-event files', () => {
    const events: EventRecord[] = [
      { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'A', start: 'x', end: 'y' } },
      { id: 'evt_2', rev: 2, deviceId: 'dev_b', updatedAt: '2026-01-02T00:00:00Z', payload: { title: 'B', start: 'x', end: 'y' } },
    ];
    const files = splitEvents(events);
    expect(files.length).toBe(2);
    expect(files[0].path).toBe('appDataFolder/events/evt_evt_1.json');
    expect(files[1].path).toBe('appDataFolder/events/evt_evt_2.json');
  });

  it('eventFilePath returns correct path', () => {
    expect(eventFilePath('evt_abc123')).toBe('appDataFolder/events/evt_evt_abc123.json');
  });

  it('migrateToPerEvent returns files and marks migration done', () => {
    const events: EventRecord[] = [
      { id: 'evt_1', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'A', start: 'x', end: 'y' } },
    ];
    const result = migrateToPerEvent(events);
    expect(result.files.length).toBe(1);
    expect(result.migrationDone).toBe(true);
  });

  it('migrateToPerEvent is idempotent — returns empty if already migrated', () => {
    const result = migrateToPerEvent([]);
    expect(result.files.length).toBe(0);
    expect(result.migrationDone).toBe(true);
  });
});
