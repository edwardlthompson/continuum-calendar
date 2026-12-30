import { describe, it, expect } from 'vitest';
import { mergeRecords } from './merge';
import type { EventRecord } from './merge';
import { conflictFieldDiff, resolveConflict } from './conflictResolve';

const base = (deviceId: string, title: string, extra: Record<string, unknown> = {}): EventRecord => ({
  id: 'evt_1',
  rev: 2,
  deviceId,
  updatedAt: '2026-12-01T00:00:00Z',
  payload: { title, start: '2026-12-29T09:00', end: '2026-12-29T10:00', ...extra },
});

describe('conflictFieldDiff', () => {
  it('lists only the keys whose values differ, sorted', () => {
    const a = { title: 'A', start: 's', end: 'e', location: 'Room 1' };
    const b = { title: 'B', start: 's', end: 'e', tags: ['x'] };
    expect(conflictFieldDiff(a, b)).toEqual(['location', 'tags', 'title']);
  });

  it('treats identical payloads as having no differences', () => {
    const p = { title: 'A', start: 's', end: 'e', n: 1 };
    expect(conflictFieldDiff(p, { n: 1, end: 'e', start: 's', title: 'A' })).toEqual([]);
  });
});

describe('resolveConflict', () => {
  it('keeps the current payload and clears the conflict marker', () => {
    const merged = mergeRecords(base('dev_a', 'Local'), base('dev_b', 'Remote'))!;
    expect(merged.conflict).toBeDefined();
    const out = resolveConflict(merged, 'keep-current', 'dev_a', '2026-12-29T12:00:00Z');
    expect(out.conflict).toBeUndefined();
    expect(out.payload.title).toBe(merged.payload.title);
    expect(out.rev).toBe(merged.rev + 1);
    expect(out.deviceId).toBe('dev_a');
    expect(out.updatedAt).toBe('2026-12-29T12:00:00Z');
  });

  it('switches to the other side when asked', () => {
    const merged = mergeRecords(base('dev_a', 'Local'), base('dev_b', 'Remote'))!;
    const other = merged.conflict!.with;
    const out = resolveConflict(merged, 'use-other', 'dev_a', '2026-12-29T12:00:00Z');
    expect(out.payload).toEqual(other);
    expect(out.conflict).toBeUndefined();
  });

  it('returns a record without a conflict unchanged', () => {
    const plain = base('dev_a', 'Only');
    expect(resolveConflict(plain, 'use-other', 'dev_a', 'now')).toBe(plain);
  });

  it('a resolved record beats the stale remote copy on the next merge', () => {
    const local = base('dev_a', 'Local');
    const remote = base('dev_b', 'Remote');
    const merged = mergeRecords(local, remote)!;
    const resolved = resolveConflict(merged, 'keep-current', 'dev_a', 'now');
    const next = mergeRecords(resolved, remote)!;
    expect(next.conflict).toBeUndefined();
    expect(next.payload.title).toBe(resolved.payload.title);
  });
});
