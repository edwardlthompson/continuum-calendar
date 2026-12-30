import { describe, it, expect } from 'vitest'
import { applyLocalSnapshot, reconcileRecords } from './syncState'
import type { EventRecord } from './merge'

const payload = (title: string) => ({ title, start: 's', end: 'e' })
const rec = (id: string, rev: number, title: string, deviceId = 'dev-a'): EventRecord => ({
  id,
  rev,
  deviceId,
  updatedAt: '2026-06-01T00:00:00Z',
  payload: payload(title),
})
const NOW = '2026-06-03T00:00:00Z'

describe('applyLocalSnapshot', () => {
  it('keeps unchanged records, bumps changed ones, adds new ones', () => {
    const prev = [rec('a', 2, 'same'), rec('b', 5, 'old')]
    const next = applyLocalSnapshot(prev, [{ id: 'a', payload: payload('same') }, { id: 'b', payload: payload('new') }, { id: 'c', payload: payload('fresh') }], 'dev-b', NOW)
    expect(next.find((r) => r.id === 'a')).toBe(prev[0])
    expect(next.find((r) => r.id === 'b')).toMatchObject({ rev: 6, deviceId: 'dev-b', payload: payload('new') })
    expect(next.find((r) => r.id === 'c')).toMatchObject({ rev: 1, deviceId: 'dev-b' })
  })

  it('writes a tombstone for an event that disappeared locally', () => {
    const next = applyLocalSnapshot([rec('gone', 4, 'x')], [], 'dev-b', NOW)
    expect(next).toEqual([
      expect.objectContaining({ id: 'gone', rev: 5, deleted: true, deletedAt: NOW, deviceId: 'dev-b' }),
    ])
  })

  it('keeps existing tombstones when the event is still absent', () => {
    const tomb = { ...rec('t', 7, 'x'), deleted: true, deletedAt: NOW }
    expect(applyLocalSnapshot([tomb], [], 'dev-b', NOW)).toEqual([tomb])
  })
})

describe('reconcileRecords', () => {
  it('takes the higher revision when both sides diverge', () => {
    const local = [rec('a', 3, 'local edit')]
    const remote = [rec('a', 2, 'stale'), rec('b', 1, 'remote only')]
    const { records, conflicts } = reconcileRecords(local, remote)
    expect(conflicts).toEqual([])
    expect(records.find((r) => r.id === 'a')?.payload.title).toBe('local edit')
    expect(records.find((r) => r.id === 'b')?.payload.title).toBe('remote only')
  })

  it('reports a same-revision divergence as a conflict with both payloads', () => {
    const local = [rec('a', 4, 'mine', 'dev-a')]
    const remote = [rec('a', 4, 'theirs', 'dev-z')]
    const { records, conflicts } = reconcileRecords(local, remote)
    expect(conflicts).toHaveLength(1)
    expect(records[0]?.conflict?.with.title).toBe('mine')
    expect(records[0]?.payload.title).toBe('theirs')
  })

  it('lets a newer tombstone beat a stale live copy', () => {
    const tomb = { ...rec('a', 5, 'x'), deleted: true, deletedAt: NOW }
    const { records } = reconcileRecords([tomb], [rec('a', 4, 'live')])
    expect(records[0]?.deleted).toBe(true)
  })
})
