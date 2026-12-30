import { describe, it, expect } from 'vitest'
import { encryptRecord, decryptRecord, type EncryptedRecord } from './encryption'
import { rotateEnvelopes, secretOpensEnvelopes } from './keyRotation'
import { generateRecoveryKey, validateRecoveryKey } from './recoveryKey'
import type { EventRecord } from './merge'

const rec = (id: string): EventRecord => ({
  id,
  rev: 1,
  deviceId: 'dev',
  updatedAt: '2026-06-01T00:00:00Z',
  payload: { title: `event ${id}`, start: 's', end: 'e' },
})

describe('key rotation', () => {
  it('re-encrypts every envelope under the new secret and keeps the payloads', async () => {
    const envs = [await encryptRecord(rec('a'), 'old'), await encryptRecord(rec('b'), 'old')]
    const { rotated, failed } = await rotateEnvelopes(envs, 'old', 'new')
    expect(failed).toEqual([])
    expect(await secretOpensEnvelopes(rotated, 'new')).toBe(true)
    expect(await secretOpensEnvelopes(rotated, 'old')).toBe(false)
    const back = await decryptRecord(rotated[1]!, 'new')
    expect(back.payload.title).toBe('event b')
  })

  it('reports records that do not open and leaves them unchanged', async () => {
    const good = await encryptRecord(rec('good'), 'old')
    const foreign = await encryptRecord(rec('foreign'), 'someone-else')
    const { rotated, failed } = await rotateEnvelopes([good, foreign], 'old', 'new')
    expect(failed).toEqual(['foreign'])
    expect(rotated[1]).toEqual(foreign)
  })

  it('a recovery key works as a secret and can be the rotation target', async () => {
    const key = await generateRecoveryKey()
    const normalized = (await validateRecoveryKey(key))!
    const envs: EncryptedRecord[] = [await encryptRecord(rec('x'), 'pw')]
    const { rotated } = await rotateEnvelopes(envs, 'pw', normalized)
    expect(await secretOpensEnvelopes(rotated, normalized)).toBe(true)
  })

  it('secretOpensEnvelopes is false for an empty list', async () => {
    expect(await secretOpensEnvelopes([], 'x')).toBe(false)
  })
})
