import { describe, it, expect } from 'vitest'
import { createVault, openRecord, sealRecord, unlockVault } from './vault'
import { rotateVaultFile, VaultRotationError } from './vaultRotate'
import type { VaultFile, VaultRemote, VaultTransport } from './vaultSync'
import type { EventRecord } from './merge'

function memoryTransport(initial: VaultFile | null, version: string | null = 'v1') {
  let file = initial
  let ver = version
  let writes = 0
  const transport: VaultTransport = {
    async read(): Promise<VaultRemote> {
      return { version: ver, file }
    },
    async write(next: VaultFile, expected: string | null): Promise<boolean> {
      if (expected !== ver) return false
      file = next
      ver = `v${writes + 2}`
      writes += 1
      return true
    },
  }
  return { transport, current: () => file, writes: () => writes, bumpVersion: () => (ver = 'moved') }
}

const rec = (id: string, title: string, deleted = false): EventRecord => ({
  id,
  rev: 1,
  deviceId: 'dev-a',
  updatedAt: '2027-01-01T00:00:00.000Z',
  payload: { title, start: '2027-01-05T09:00:00.000Z', end: '2027-01-05T10:00:00.000Z' },
  ...(deleted ? { deleted: true } : {}),
})

async function remoteVault(secret: string, records: EventRecord[]) {
  const { meta, key } = await createVault(secret)
  const sealed = []
  for (const r of records) sealed.push(await sealRecord(r, key))
  return { file: { v: 1 as const, vault: meta, records: sealed }, key }
}

describe('rotateVaultFile', () => {
  it('re-seals every record under the new secret and the old secret stops unlocking', async () => {
    const { file, key } = await remoteVault('old passphrase', [rec('a', 'Dentist'), rec('b', 'Gone', true)])
    const mem = memoryTransport(file)
    const rotated = await rotateVaultFile(mem.transport, key, 'new passphrase 2027')

    expect(mem.writes()).toBe(1)
    const stored = mem.current()!
    expect(stored.records).toHaveLength(2)
    expect(await unlockVault('new passphrase 2027', stored.vault)).not.toBeNull()
    expect(await unlockVault('old passphrase', stored.vault)).toBeNull()

    const opened = await Promise.all(stored.records.map((r) => openRecord(r, rotated.key)))
    expect(opened.map((r) => r.id).sort()).toEqual(['a', 'b'])
    expect(opened.find((r) => r.id === 'a')?.payload.title).toBe('Dentist')
    expect(opened.find((r) => r.id === 'b')?.deleted).toBe(true)
  })

  it('refuses when a remote record belongs to another vault, and writes nothing', async () => {
    const mine = await remoteVault('old passphrase', [rec('a', 'Mine')])
    const other = await createVault('someone else')
    const foreign = await sealRecord(rec('x', 'Theirs'), other.key)
    const file = { ...mine.file, records: [...mine.file.records, foreign] }
    const mem = memoryTransport(file)

    await expect(rotateVaultFile(mem.transport, mine.key, 'new')).rejects.toMatchObject({ code: 'FOREIGN_RECORDS', count: 1 })
    expect(mem.writes()).toBe(0)
    expect(mem.current()).toBe(file)
  })

  it('does not overwrite a vault that changed after it was read', async () => {
    const { file, key } = await remoteVault('old passphrase', [rec('a', 'Dentist')])
    const mem = memoryTransport(file)
    const rotating = rotateVaultFile(mem.transport, key, 'new')
    mem.bumpVersion()
    await expect(rotating).rejects.toBeInstanceOf(VaultRotationError)
    await expect(rotating).rejects.toMatchObject({ code: 'WRITE_CONFLICT' })
    expect(mem.current()).toBe(file)
  })

  it('reports a missing remote vault instead of creating one silently', async () => {
    const { key } = await createVault('x')
    const mem = memoryTransport(null, null)
    await expect(rotateVaultFile(mem.transport, key, 'new')).rejects.toMatchObject({ code: 'NO_REMOTE_VAULT' })
  })

  it('returns the new key so the session can continue without a second unlock', async () => {
    const { file, key } = await remoteVault('old passphrase', [rec('a', 'Dentist')])
    const result = await rotateVaultFile(memoryTransport(file).transport, key, 'new secret')
    expect(await unlockVault('new secret', result.meta)).toEqual(result.key)
  })
})
