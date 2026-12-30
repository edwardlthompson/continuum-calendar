import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { classifySyncSource, formatAge, STALE_AFTER_MS, summarizeSyncHealth } from './syncHealth.ts'

const NOW = Date.parse('2026-06-10T12:00:00Z')
const ago = (ms: number) => new Date(NOW - ms).toISOString()

describe('syncHealth', () => {
  it('turned-off sources are reported as off and ignored in the overall level', () => {
    const { rows, overall } = summarizeSyncHealth(
      [
        { id: 'g', label: 'Google', enabled: true, lastSyncedAt: ago(60_000) },
        { id: 'c', label: 'CalDAV', enabled: false },
      ],
      NOW,
    )
    assert.equal(rows[1]!.level, 'off')
    assert.equal(overall, 'ok')
  })

  it('a recent sync is ok, an old one is stale, an error wins', () => {
    assert.equal(classifySyncSource({ id: 'a', label: 'A', enabled: true, lastSyncedAt: ago(5 * 60_000) }, NOW).level, 'ok')
    assert.equal(
      classifySyncSource({ id: 'a', label: 'A', enabled: true, lastSyncedAt: ago(STALE_AFTER_MS + 1) }, NOW).level,
      'stale',
    )
    const err = summarizeSyncHealth(
      [
        { id: 'a', label: 'A', enabled: true, lastSyncedAt: ago(1000) },
        { id: 'b', label: 'B', enabled: true, lastSyncedAt: ago(1000), lastError: 'HTTP 401' },
      ],
      NOW,
    )
    assert.equal(err.overall, 'error')
  })

  it('never-synced sources are unknown, not falsely ok, and pending items are shown', () => {
    const row = classifySyncSource({ id: 'd', label: 'Drive', enabled: true, pending: 3 }, NOW)
    assert.equal(row.level, 'unknown')
    assert.match(row.detail, /3 waiting to push/)
  })

  it('formatAge picks sensible units', () => {
    assert.equal(formatAge(10_000), 'just now')
    assert.equal(formatAge(5 * 60_000), '5 min ago')
    assert.equal(formatAge(3 * 3_600_000), '3 h ago')
    assert.equal(formatAge(5 * 86_400_000), '5 days ago')
  })
})
