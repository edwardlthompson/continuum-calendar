import { describe, it } from 'node:test'
import assert from 'node:assert'

import { getCountdownText } from './countdown.ts'

describe('getCountdownText', () => {
  const mockNow = new Date('2026-12-24T12:00:00Z')

  it('returns null for no start', () => {
    assert.strictEqual(getCountdownText(null, mockNow), null)
    assert.strictEqual(getCountdownText(undefined, mockNow), null)
  })

  it('returns null for invalid start', () => {
    assert.strictEqual(getCountdownText(new Date('invalid'), mockNow), null)
  })

  it('returns null for start in the past', () => {
    const past = new Date('2026-12-24T11:00:00Z')
    assert.strictEqual(getCountdownText(past, mockNow), null)
  })

  it('returns countdown for start less than one hour away', () => {
    const soon = new Date('2026-12-24T12:15:00Z') // 15 mins away
    assert.strictEqual(getCountdownText(soon, mockNow), 'starts in 15m')
  })

  it('returns null for start more than one hour away', () => {
    const later = new Date('2026-12-24T13:01:00Z') // 61 mins away
    assert.strictEqual(getCountdownText(later, mockNow), null)
  })
})
