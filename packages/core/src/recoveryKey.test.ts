import { describe, it, expect } from 'vitest'
import { generateRecoveryKey, normalizeRecoveryKey, validateRecoveryKey } from './recoveryKey'

describe('recovery key', () => {
  it('generates a grouped key that validates to its normalised form', async () => {
    const key = await generateRecoveryKey()
    expect(key).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4})+$/)
    const ok = await validateRecoveryKey(key)
    expect(ok).toBe(normalizeRecoveryKey(key))
  })

  it('tolerates lowercase, spaces, and Crockford look-alikes', async () => {
    const key = await generateRecoveryKey()
    const sloppy = key.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l')
    expect(await validateRecoveryKey(sloppy)).toBe(normalizeRecoveryKey(key))
  })

  it('rejects a single-character typo via the checksum', async () => {
    const key = await generateRecoveryKey()
    const compact = normalizeRecoveryKey(key)
    const flipped = compact[0] === '2' ? '3' : '2'
    const typo = flipped + compact.slice(1)
    expect(await validateRecoveryKey(typo)).toBeNull()
  })

  it('rejects wrong length and non-alphabet input', async () => {
    expect(await validateRecoveryKey('ABCD-EF')).toBeNull()
    expect(await validateRecoveryKey('!!!!')).toBeNull()
  })
})
