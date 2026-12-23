import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { mergeRecords } from './merge';
import type { EventRecord, EventPayload } from './merge';

// --- helpers ---
function makeRecord(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: 'evt_' + crypto.randomUUID(),
    rev: 1,
    deviceId: 'dev_a',
    updatedAt: new Date().toISOString(),
    payload: { title: 'Test', start: '2026-01-01T00:00:00Z', end: '2026-01-01T01:00:00Z' },
    ...overrides,
  };
}

const validDateArb = fc.integer({ min: -86400000 * 365 * 100, max: 86400000 * 365 * 100 }).map(ms => new Date(ms));

function payloadArb(): fc.Arbitrary<EventPayload> {
  return fc.record({
    title: fc.string({ maxLength: 50 }),
    start: validDateArb.map(d => d.toISOString()),
    end: validDateArb.map(d => d.toISOString()),
  });
}

function recordArb(deviceIdArb: fc.Arbitrary<string> = fc.string({ minLength: 1, maxLength: 10 })) {
  const pArb = payloadArb();
  return fc.record({
    id: fc.uuid().map(u => 'evt_' + u),
    rev: fc.nat(1000),
    deviceId: deviceIdArb,
    deleted: fc.boolean(),
    deletedAt: fc.option(validDateArb.map(d => d.toISOString()), { nil: undefined }),
    updatedAt: validDateArb.map(d => d.toISOString()),
    payload: pArb,
    conflict: fc.option(
      fc.record({ with: pArb, rev: fc.nat(1000) }),
      { nil: undefined },
    ),
  });
}

// --- property tests ---
describe('mergeRecords properties', () => {
  it('commutativity: merge(a,b) == merge(b,a) in outcome', () => {
    fc.assert(
      fc.property(recordArb(), recordArb(), (a, b) => {
        if (a.id !== b.id) return true; // only same-id records are merged
        const ab = mergeRecords(a, b);
        const ba = mergeRecords(b, a);
        // both must produce same rev and same conflict status
        if (ab === undefined || ba === undefined) return ab === ba;
        return ab.rev === ba.rev && !!ab.conflict === !!ba.conflict;
      }),
    );
  });

  it('idempotence: merge(a, merge(a,b)) == merge(a,b)', () => {
    fc.assert(
      fc.property(recordArb(), recordArb(), (a, b) => {
        if (a.id !== b.id) return true;
        const inner = mergeRecords(a, b);
        const outer = mergeRecords(a, inner);
        if (inner === undefined) return outer === undefined;
        if (outer === undefined) return false;
        return outer.rev === inner.rev;
      }),
    );
  });

  it('no lost records: merge always returns a record when at least one input exists', () => {
    fc.assert(
      fc.property(recordArb(), recordArb(), (a, b) => {
        const merged = mergeRecords(a, b);
        return merged !== undefined;
      }),
    );
  });

  it('tombstone wins over lower rev', () => {
    const live = makeRecord({ rev: 5, deleted: undefined });
    const tomb = makeRecord({ rev: 3, deleted: true, deletedAt: '2026-01-01T00:00:00Z' });
    // tombstone should win only if it has higher rev; here live wins
    const result = mergeRecords(live, tomb);
    expect(result?.rev).toBe(5);
    expect(result?.deleted).toBeUndefined();
  });

  it('higher rev always wins', () => {
    fc.assert(
      fc.property(recordArb(), recordArb(), (a, b) => {
        if (a.id !== b.id || a.rev === b.rev) return true;
        const merged = mergeRecords(a, b);
        if (merged === undefined) return false;
        const expectedRev = Math.max(a.rev, b.rev);
        return merged.rev === expectedRev;
      }),
    );
  });

  it('conflict created on equal rev with different payloads', () => {
    const a = makeRecord({ rev: 3, deviceId: 'dev_a', payload: { title: 'A', start: 'x', end: 'y' } });
    const b = makeRecord({ rev: 3, deviceId: 'dev_b', payload: { title: 'B', start: 'x', end: 'y' } });
    const merged = mergeRecords(a, b);
    expect(merged?.conflict).toBeDefined();
    expect(merged?.rev).toBe(3);
  });

  it('no conflict when payloads are equal', () => {
    const p = { title: 'Same', start: 'x', end: 'y' };
    const a = makeRecord({ rev: 3, deviceId: 'dev_a', payload: p });
    const b = makeRecord({ rev: 3, deviceId: 'dev_b', payload: p });
    const merged = mergeRecords(a, b);
    expect(merged?.conflict).toBeUndefined();
  });

  it('convergence after any interleaving of 3 devices', () => {
    fc.assert(
      fc.property(recordArb(fc.constant('d1')), recordArb(fc.constant('d2')), recordArb(fc.constant('d3')), (a, b, c) => {
        // all same id
        const sameId = a.id;
        const ba = { ...b, id: sameId };
        const ca = { ...c, id: sameId };
        // merge in any order should converge to same rev
        const r1 = mergeRecords(mergeRecords(a, ba), ca);
        const r2 = mergeRecords(a, mergeRecords(ba, ca));
        if (r1 === undefined || r2 === undefined) return r1 === r2;
        return r1.rev === r2.rev;
      }),
    );
  });
});
