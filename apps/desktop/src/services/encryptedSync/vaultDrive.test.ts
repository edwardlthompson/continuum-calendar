import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createDriveVaultTransport, isVaultFile, type VaultFetch } from './vaultDrive.ts'

const meta = { v: 1, salt: 'c2FsdA==', check: { v: 1, id: 'c', rev: 0, deviceId: '', deleted: false, updatedAt: '', enc: { kdf: 'PBKDF2-SHA256', iter: 1, salt: '', nonce: 'n', ct: 'c' } } }
const file = { v: 1, vault: meta, records: [] }

function scripted(responses: Array<() => Response>): { fetch: VaultFetch; calls: Array<{ url: string; init?: RequestInit }> } {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const queue = [...responses]
  const fetch: VaultFetch = async (url, init) => {
    calls.push({ url, init })
    const next = queue.shift()
    if (!next) throw new Error(`unexpected request ${url}`)
    return next()
  }
  return { fetch, calls }
}

describe('isVaultFile', () => {
  it('accepts a well-formed vault file and rejects others', () => {
    assert.equal(isVaultFile(file), true)
    assert.equal(isVaultFile({ v: 2, vault: meta, records: [] }), false)
    assert.equal(isVaultFile({ v: 1, vault: { salt: 1 }, records: [] }), false)
    assert.equal(isVaultFile(null), false)
  })
})

describe('createDriveVaultTransport', () => {
  it('reports no file when none exists in appData', async () => {
    const s = scripted([() => Response.json({ files: [] })])
    const out = await createDriveVaultTransport(s.fetch).read()
    assert.deepEqual(out, { version: null, file: null })
    assert.match(s.calls[0]!.url, /spaces=appDataFolder/)
  })

  it('reads the file with its ETag', async () => {
    const s = scripted([
      () => Response.json({ files: [{ id: 'F1' }] }),
      () => new Response(JSON.stringify(file), { headers: { ETag: '"e1"' } }),
    ])
    const out = await createDriveVaultTransport(s.fetch).read()
    assert.equal(out.version, '"e1"')
    assert.deepEqual(out.file, file)
  })

  it('refuses to proceed when the file is not a vault, so it is never overwritten', async () => {
    const s = scripted([
      () => Response.json({ files: [{ id: 'F1' }] }),
      () => new Response('{"something":"else"}'),
    ])
    await assert.rejects(createDriveVaultTransport(s.fetch).read(), /VAULT_FILE_UNREADABLE/)
  })

  it('sends If-Match on update and reports a 412 as a lost race', async () => {
    const s = scripted([
      () => Response.json({ files: [{ id: 'F1' }] }),
      () => new Response(JSON.stringify(file), { headers: { ETag: '"e1"' } }),
      () => new Response(null, { status: 412 }),
    ])
    const t = createDriveVaultTransport(s.fetch)
    const remote = await t.read()
    assert.equal(await t.write(file, remote.version), false)
    const put = s.calls[2]!.init!
    assert.equal(put.method, 'PATCH')
    assert.equal((put.headers as Record<string, string>)['If-Match'], '"e1"')
  })

  it('creates the appData file first when none exists', async () => {
    const s = scripted([
      () => Response.json({ files: [] }),
      () => Response.json({ id: 'NEW' }),
      () => new Response('{}', { status: 200 }),
    ])
    const t = createDriveVaultTransport(s.fetch)
    await t.read()
    assert.equal(await t.write(file, null), true)
    assert.match(s.calls[1]!.url, /\/files$/)
    assert.match(s.calls[2]!.url, /files\/NEW\?uploadType=media/)
  })
})
