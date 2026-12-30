// Google Drive appDataFolder transport for the encrypted vault file. The fetch is injected (the
// caller adds the bearer token), so the protocol logic runs under node --test.
import type { VaultFile, VaultRemote, VaultTransport } from '@continuum/core'

export const VAULT_FILE_NAME = 'continuum-vault.json'
const DRIVE = 'https://www.googleapis.com/drive/v3'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3'

export type VaultFetch = (url: string, init?: RequestInit) => Promise<Response>

/** Shape check for the downloaded file. A file that fails it is never overwritten. */
export function isVaultFile(value: unknown): value is VaultFile {
  if (!value || typeof value !== 'object') return false
  const f = value as Partial<VaultFile>
  return (
    f.v === 1 &&
    typeof f.vault?.salt === 'string' &&
    typeof f.vault?.check === 'object' &&
    f.vault.check !== null &&
    Array.isArray(f.records)
  )
}

export function createDriveVaultTransport(fetchFn: VaultFetch): VaultTransport {
  let fileId: string | null = null

  async function findFileId(): Promise<string | null> {
    const q = encodeURIComponent(`name='${VAULT_FILE_NAME}'`)
    const res = await fetchFn(`${DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id)`)
    if (!res.ok) throw new Error(`VAULT_LIST_${res.status}`)
    const data = (await res.json()) as { files?: Array<{ id: string }> }
    return data.files?.[0]?.id ?? null
  }

  async function createFile(): Promise<string> {
    const res = await fetchFn(`${DRIVE}/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: VAULT_FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' }),
    })
    if (!res.ok) throw new Error(`VAULT_CREATE_${res.status}`)
    const created = (await res.json()) as { id?: string }
    if (!created.id) throw new Error('VAULT_CREATE_NO_ID')
    return created.id
  }

  return {
    async read(): Promise<VaultRemote> {
      fileId = await findFileId()
      if (!fileId) return { version: null, file: null }
      const res = await fetchFn(`${DRIVE}/files/${fileId}?alt=media`)
      if (!res.ok) throw new Error(`VAULT_READ_${res.status}`)
      const version = res.headers.get('ETag')
      // Unparseable or foreign content throws here, so the caller stops before any write.
      const body: unknown = await res.json()
      if (!isVaultFile(body)) throw new Error('VAULT_FILE_UNREADABLE')
      return { version, file: body }
    },

    async write(file: VaultFile, version: string | null): Promise<boolean> {
      if (!fileId) fileId = await createFile()
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (version) headers['If-Match'] = version
      const res = await fetchFn(`${UPLOAD}/files/${fileId}?uploadType=media`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(file),
      })
      if (res.status === 412) return false
      if (!res.ok) throw new Error(`VAULT_WRITE_${res.status}`)
      return true
    },
  }
}
