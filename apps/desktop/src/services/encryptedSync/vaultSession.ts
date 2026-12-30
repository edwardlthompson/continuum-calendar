// Desktop session for the encrypted sync path. The vault key lives only in memory: it is derived
// from the passphrase or recovery key on unlock and dropped on lock. Only public metadata and
// sealed records are persisted.
import {
  createVault,
  openRecord,
  resolveConflict,
  rotateVaultFile,
  sealRecord,
  syncVault,
  unlockVault,
  type ConflictChoice,
  type EncryptedRecord,
  type EventRecord,
  type VaultMeta,
  type VaultTransport,
} from '@continuum/core'
import { ensureFreshTokens } from '../../auth/googleAuth'
import { shouldSkipDrivePeerSync } from '../../auth/oauthErrors'
import { getDeviceId } from '../../auth/tokenStore'
import { assertNetworkSyncAllowed } from '../networkGate'
import { loadEvents, saveEvents } from '../../data/localStore'
import { createDriveVaultTransport } from './vaultDrive'
import { eventFromRecord, isSyncedEvent, localSnapshot, mergeSyncedEvents, eventsFromRecords } from './snapshot'

const LOCAL_KEY = 'continuum.encryptedSync.local.v1'

interface Session {
  key: Uint8Array
  meta: VaultMeta
}

let session: Session | null = null
let conflicts: EventRecord[] = []
let lastSyncedAt: string | null = null
let lastForeignCount = 0

export type UnlockOutcome = 'unlocked' | 'created' | 'wrong-secret'

function readLocalSealed(): EncryptedRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as EncryptedRecord[]) : []
  } catch {
    return []
  }
}

function writeLocalSealed(records: EncryptedRecord[]): void {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(records))
}

export interface VaultStatus {
  unlocked: boolean
  lastSyncedAt: string | null
  foreignCount: number
  conflictCount: number
}

export function getVaultStatus(): VaultStatus {
  return {
    unlocked: session !== null,
    lastSyncedAt,
    foreignCount: lastForeignCount,
    conflictCount: conflicts.length,
  }
}

export function getPendingConflicts(): EventRecord[] {
  return conflicts
}

/**
 * Unlocks the vault that already exists in the remote file (same secret on every device), or
 * creates a new one when there is none. A wrong secret leaves the session locked.
 */
export async function unlockVaultSession(secret: string, transport: VaultTransport): Promise<UnlockOutcome> {
  const remote = await transport.read()
  if (remote.file) {
    const key = await unlockVault(secret, remote.file.vault)
    if (!key) return 'wrong-secret'
    session = { key, meta: remote.file.vault }
    return 'unlocked'
  }
  const { meta, key } = await createVault(secret)
  session = { key, meta }
  return 'created'
}

export function lockVaultSession(): void {
  session = null
  conflicts = []
}

/** One round trip: pull and merge remote records, then push. Local events are replaced by the merged set. */
export async function syncVaultNow(transport: VaultTransport): Promise<VaultStatus> {
  assertNetworkSyncAllowed()
  if (!session) throw new Error('VAULT_LOCKED')
  const result = await syncVault({
    transport,
    key: session.key,
    meta: session.meta,
    deviceId: getDeviceId(),
    nowIso: new Date().toISOString(),
    snapshot: localSnapshot(loadEvents()),
    localSealed: readLocalSealed(),
  })
  writeLocalSealed(result.localSealed)
  conflicts = result.conflicts
  lastForeignCount = result.foreignCount
  lastSyncedAt = new Date().toISOString()
  saveEvents(mergeSyncedEvents(loadEvents(), eventsFromRecords(result.records)))
  return getVaultStatus()
}

/**
 * Applies the user's side-by-side choice. The resolved record gets a bumped revision, so the
 * next sync pushes it and it beats the stale remote copy.
 */
export async function resolveVaultConflict(id: string, choice: ConflictChoice): Promise<boolean> {
  const current = conflicts.find((r) => r.id === id)
  if (!current || !session) return false
  const resolved = resolveConflict(current, choice, getDeviceId(), new Date().toISOString())
  conflicts = conflicts.filter((r) => r.id !== id)
  const sealed = readLocalSealed().filter((r) => r.id !== id)
  sealed.push(await sealRecord(resolved, session.key))
  writeLocalSealed(sealed)
  saveEvents(
    loadEvents().map((e) => (e.id === id && isSyncedEvent(e) && !resolved.deleted ? eventFromRecord(resolved) : e)),
  )
  return true
}

/**
 * Re-keys the vault under a new passphrase or recovery key. The remote file is replaced in one
 * guarded write; local-only pending records are re-sealed so the next sync still pushes them.
 * Other devices must unlock again with the new secret.
 */
export async function rotateVaultSecret(newSecret: string, transport: VaultTransport): Promise<VaultStatus> {
  assertNetworkSyncAllowed()
  if (!session) throw new Error('VAULT_LOCKED')
  const oldKey = session.key
  const rotation = await rotateVaultFile(transport, oldKey, newSecret)
  const local: EncryptedRecord[] = []
  for (const env of readLocalSealed()) {
    try {
      local.push(await sealRecord(await openRecord(env, oldKey), rotation.key))
    } catch {
      local.push(env)
    }
  }
  session = { key: rotation.key, meta: rotation.meta }
  writeLocalSealed(local)
  lastForeignCount = 0
  lastSyncedAt = new Date().toISOString()
  return getVaultStatus()
}

/** Drive transport whose requests carry the signed-in account's bearer token. */
export function driveVaultTransport(): VaultTransport {
  return createDriveVaultTransport(async (url, init) => {
    const tokens = await ensureFreshTokens()
    if (!tokens) throw new Error('Not authenticated')
    if (shouldSkipDrivePeerSync(tokens.scope)) throw new Error('Google Drive app data access is not granted')
    const headers = new Headers(init?.headers)
    headers.set('Authorization', `Bearer ${tokens.accessToken}`)
    return fetch(url, { ...init, headers })
  })
}
