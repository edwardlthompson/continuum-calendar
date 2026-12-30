import { describe, it, expect } from 'vitest'
import { createVault, sealRecord } from './vault'
import { syncVault, type VaultFile, type VaultRemote, type VaultTransport } from './vaultSync'
import type { EventRecord } from './merge'

function memoryTransport(initial: VaultFile | null = null) {
  let file = initial
  let version = initial ? 'v1' : null
  let writes = 0
  const transport: VaultTransport = {
    async read(): Promise<VaultRemote> {
      return { version, file }
    },
    async write(next, expected) {
      writes++
      if (expected !== version) return false
      file = next
      version = `v${writes + 1}`
      return true
    },
  }
  return {
    transport,
    get file() {
      return file
    },
    bumpRemote(other: VaultFile) {
      file = other
      version = `${version}-other`
    },
  }
}

const NOW = '2026-06-03T00:00:00Z'
const item = (id: string, title: string) => ({ id, payload: { title, start: 's', end: 'e' } })

describe('syncVault', () => {
  it('pushes local events into an empty vault and returns them as records', async () => {
    const { meta, key } = await createVault('pw')
    const mem = memoryTransport()
    const out = await syncVault({ transport: mem.transport, key, meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [item('a', 'Lunch')], localSealed: [] })
    expect(out.records.map((r) => r.payload.title)).toEqual(['Lunch'])
    expect(out.conflicts).toEqual([])
    expect(mem.file?.records).toHaveLength(1)
    expect(mem.file?.vault).toEqual(meta)
  })

  it('pulls a record written by another device, and propagates a deletion', async () => {
    const { meta, key } = await createVault('pw')
    const remoteRec: EventRecord = { id: 'r', rev: 2, deviceId: 'dev-b', updatedAt: NOW, payload: { title: 'Remote', start: 's', end: 'e' } }
    const mem = memoryTransport({ v: 1, vault: meta, records: [await sealRecord(remoteRec, key)] })
    const pulled = await syncVault({ transport: mem.transport, key, meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [], localSealed: [] })
    expect(pulled.records.map((r) => r.id)).toEqual(['r'])

    // The device now deletes it locally: the next round must leave a tombstone remotely.
    const deleted = await syncVault({ transport: mem.transport, key, meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [], localSealed: pulled.localSealed })
    expect(deleted.records).toEqual([expect.objectContaining({ id: 'r', deleted: true, rev: 3 })])
  })

  it('retries after a concurrent remote write and keeps the other side', async () => {
    const { meta, key } = await createVault('pw')
    const mem = memoryTransport({ v: 1, vault: meta, records: [] })
    const other = await sealRecord({ id: 'o', rev: 1, deviceId: 'dev-z', updatedAt: NOW, payload: { title: 'Other', start: 's', end: 'e' } }, key)
    const original = mem.transport.read.bind(mem.transport)
    let raced = false
    mem.transport.read = async () => {
      const snap = await original()
      if (!raced) {
        raced = true
        mem.bumpRemote({ v: 1, vault: meta, records: [other] })
      }
      return snap
    }
    const out = await syncVault({ transport: mem.transport, key, meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [item('a', 'Mine')], localSealed: [] })
    expect(out.records.map((r) => r.id).sort()).toEqual(['a', 'o'])
    expect(mem.file?.records).toHaveLength(2)
  })

  it('carries envelopes from another vault through unchanged', async () => {
    const mine = await createVault('mine')
    const theirs = await createVault('theirs')
    const foreign = await sealRecord({ id: 'x', rev: 1, deviceId: 'dev-q', updatedAt: NOW, payload: { title: 'Foreign', start: 's', end: 'e' } }, theirs.key)
    const mem = memoryTransport({ v: 1, vault: mine.meta, records: [foreign] })
    const out = await syncVault({ transport: mem.transport, key: mine.key, meta: mine.meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [item('a', 'Mine')], localSealed: [] })
    expect(out.foreignCount).toBe(1)
    expect(mem.file?.records.map((r) => r.id).sort()).toEqual(['a', 'x'])
  })

  it('reports same-revision divergence as a conflict', async () => {
    const { meta, key } = await createVault('pw')
    const remote = await sealRecord({ id: 'c', rev: 1, deviceId: 'dev-z', updatedAt: NOW, payload: { title: 'Theirs', start: 's', end: 'e' } }, key)
    const mem = memoryTransport({ v: 1, vault: meta, records: [remote] })
    const out = await syncVault({ transport: mem.transport, key, meta, deviceId: 'dev-a', nowIso: NOW, snapshot: [item('c', 'Mine')], localSealed: [] })
    expect(out.conflicts).toHaveLength(1)
    expect(out.conflicts[0]?.conflict?.with.title).toBe('Mine')
  })
})
