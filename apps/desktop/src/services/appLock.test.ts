import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createPinRecord,
  idleLockDue,
  isValidPin,
  loadPinRecord,
  lockoutMs,
  savePinRecord,
  verifyPin,
  type PinRecord,
} from './appLock.ts'

describe('appLock', () => {
  it('accepts 4–8 digit PINs only', () => {
    assert.equal(isValidPin('1234'), true)
    assert.equal(isValidPin('12345678'), true)
    assert.equal(isValidPin('123'), false)
    assert.equal(isValidPin('123456789'), false)
    assert.equal(isValidPin('12a4'), false)
  })

  it('stores a hash, not the PIN, and verifies only the right PIN', async () => {
    const rec: PinRecord = await createPinRecord('4821', 3)
    assert.ok(!JSON.stringify(rec).includes('4821'))
    assert.equal(rec.idleMinutes, 3)
    assert.equal(await verifyPin('4821', rec), true)
    assert.equal(await verifyPin('4822', rec), false)
    assert.equal(await verifyPin('nope', rec), false)
  })

  it('two records for the same PIN use different salts', async () => {
    const a = await createPinRecord('1111')
    const b = await createPinRecord('1111')
    assert.notEqual(a.salt, b.salt)
    assert.notEqual(a.hash, b.hash)
  })

  it('rejects an invalid PIN at creation', async () => {
    await assert.rejects(createPinRecord('12'), /PIN must be/)
  })

  it('lockout starts after five failures and doubles up to a 15 minute cap', () => {
    assert.equal(lockoutMs(4), 0)
    assert.equal(lockoutMs(5), 60_000)
    assert.equal(lockoutMs(6), 120_000)
    assert.equal(lockoutMs(50), 15 * 60_000)
  })

  it('idle lock fires after the timeout and never when disabled', () => {
    const t0 = 1_000_000
    assert.equal(idleLockDue(t0, t0 + 4 * 60_000, 5), false)
    assert.equal(idleLockDue(t0, t0 + 5 * 60_000, 5), true)
    assert.equal(idleLockDue(t0, t0 + 999 * 60_000, 0), false)
  })

  it('persists and clears the record through a storage adapter', async () => {
    const mem = new Map<string, string>()
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    }
    const rec = await createPinRecord('9999')
    savePinRecord(rec, storage)
    assert.deepEqual(loadPinRecord(storage), rec)
    savePinRecord(null, storage)
    assert.equal(loadPinRecord(storage), null)
  })
})
