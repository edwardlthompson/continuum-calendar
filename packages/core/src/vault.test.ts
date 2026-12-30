import { describe, it, expect } from 'vitest'
import { createVault, openRecord, sealRecord, unlockVault } from './vault'
import type { EventRecord } from './merge'

const rec = (id: string, title = `event ${id}`): EventRecord => ({
  id,
  rev: 3,
  deviceId: 'dev-a',
  updatedAt: '2026-06-01T00:00:00Z',
  payload: { title, start: '2026-06-01T10:00:00', end: '2026-06-01T11:00:00' },
})

describe('vault', () => {
  it('unlocks with the same secret and rejects a wrong one', async () => {
    const { meta, key } = await createVault('correct horse')
    expect(key.length).toBe(32)
    expect(await unlockVault('correct horse', meta)).not.toBeNull()
    expect(await unlockVault('wrong secret', meta)).toBeNull()
  })

  it('seals and opens records under the shared key without a per-record salt', async () => {
    const { key } = await createVault('pw');
    const sealed = await sealRecord(rec('a'), key)
    expect(sealed.enc.salt).toBe('')
    const opened = await openRecord(sealed, key)
    expect(opened).toEqual({ ...rec('a'), deleted: undefined, deletedAt: undefined })
  })

  it('keeps tombstones and binds the envelope metadata to the ciphertext', async () => {
    const { key } = await createVault('pw')
    const tomb = { ...rec('t'), deleted: true, deletedAt: '2026-06-02T00:00:00Z' }
    const opened = await openRecord(await sealRecord(tomb, key), key)
    expect(opened.deleted).toBe(true)
    expect(opened.deletedAt).toBe('2026-06-02T00:00:00Z')

    const sealed = await sealRecord(rec('a'), key)
    await expect(openRecord({ ...sealed, rev: 99 }, key)).rejects.toThrow()
  })

  it('cannot open records sealed under a different vault', async () => {
    const a = await createVault('one')
    const b = await createVault('two')
    await expect(openRecord(await sealRecord(rec('x'), a.key), b.key)).rejects.toThrow()
  })
})
