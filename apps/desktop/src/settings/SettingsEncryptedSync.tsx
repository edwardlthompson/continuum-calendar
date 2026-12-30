import { useState } from 'react'
import { conflictFieldDiff, type EventRecord } from '@continuum/core'
import { SettingsRow } from './settingsUi'
import { passphraseCanChange } from './passphraseChange'
import {
  driveVaultTransport,
  getPendingConflicts,
  getVaultStatus,
  lockVaultSession,
  resolveVaultConflict,
  rotateVaultSecret,
  syncVaultNow,
  unlockVaultSession,
} from '../services/encryptedSync/vaultSession'

const UNLOCK_MESSAGES = {
  unlocked: 'Vault unlocked.',
  created: 'New vault created. Keep your passphrase or recovery key safe: it cannot be recovered.',
  'wrong-secret': 'That passphrase does not open this vault.',
} as const

function show(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value) ?? ''
}

function ConflictCard({ record, onResolve }: { record: EventRecord; onResolve: (choice: 'keep-current' | 'use-other') => void }) {
  const other: EventRecord['payload'] = record.conflict?.with ?? { title: '', start: '', end: '' }
  const fields = conflictFieldDiff(record.payload, other)
  return (
    <div className="rounded border border-[var(--cc-border)] p-2 text-sm" data-testid="vault-conflict">
      <p className="font-medium">{show(record.payload.title)}</p>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-x-2 gap-y-1 text-xs">
        <span />
        <span className="font-medium">Kept</span>
        <span className="font-medium">Other version</span>
        {fields.map((field) => (
          <div key={field} className="contents">
            <span>{field}</span>
            <span className="break-all">{show(record.payload[field])}</span>
            <span className="break-all">{show(other[field])}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => onResolve('keep-current')}>
          Keep kept version
        </button>
        <button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => onResolve('use-other')}>
          Use other version
        </button>
      </div>
    </div>
  )
}

/** Encrypted sync: unlock the vault, sync, and resolve same-revision conflicts side by side. */
export function SettingsEncryptedSync() {
  const [secret, setSecret] = useState('')
  const [nextSecret, setNextSecret] = useState('')
  const [confirmSecret, setConfirmSecret] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [, setTick] = useState(0)
  const status = getVaultStatus()
  const conflicts = getPendingConflicts()
  const refresh = () => setTick((n) => n + 1)

  async function run(task: () => Promise<string | void>) {
    setBusy(true)
    try {
      const out = await task()
      if (out) setMessage(out)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setBusy(false)
      refresh()
    }
  }

  return (
    <SettingsRow
      label="Encrypted sync"
      column
      title="Events you create here are encrypted with your passphrase before they reach Google Drive. The key is kept in memory only."
    >
      <div className="flex flex-col gap-2">
        {status.unlocked ? (
          <>
            <div className="flex gap-2">
              <button type="button" className="rounded-lg border px-3 py-1 text-sm" disabled={busy} onClick={() => run(async () => {
                const s = await syncVaultNow(driveVaultTransport())
                return `Synced${s.foreignCount ? ` (${s.foreignCount} record(s) belong to another vault and were kept)` : ''}.`
              })}>
                Sync now
              </button>
              <button type="button" className="rounded-lg border px-3 py-1 text-sm" onClick={() => { lockVaultSession(); setMessage('Vault locked.'); refresh() }}>
                Lock
              </button>
            </div>
            <p className="text-xs">{status.lastSyncedAt ? `Last sync ${new Date(status.lastSyncedAt).toLocaleString()}` : 'Not synced yet'}</p>
            <details className="text-xs">
              <summary className="cursor-pointer">Change passphrase</summary>
              <div className="mt-2 flex flex-col gap-2">
                <p>Re-encrypts the vault in Google Drive. Other devices must unlock again with the new passphrase.</p>
                <input type="password" className="rounded border px-2 py-1 font-mono text-sm" placeholder="New passphrase (12+ characters)"
                  value={nextSecret} onChange={(e) => setNextSecret(e.target.value)} autoComplete="new-password" aria-label="New passphrase" />
                <input type="password" className="rounded border px-2 py-1 font-mono text-sm" placeholder="Repeat new passphrase"
                  value={confirmSecret} onChange={(e) => setConfirmSecret(e.target.value)} autoComplete="new-password" aria-label="Repeat new passphrase" />
                <button type="button" className="self-start rounded-lg border px-3 py-1 text-sm"
                  disabled={busy || !passphraseCanChange(nextSecret, confirmSecret)}
                  onClick={() => run(async () => {
                    await rotateVaultSecret(nextSecret, driveVaultTransport())
                    setNextSecret('')
                    setConfirmSecret('')
                    return 'Passphrase changed and the vault re-encrypted.'
                  })}>
                  Change passphrase
                </button>
              </div>
            </details>
            {conflicts.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm">{conflicts.length} conflict(s) need a choice.</p>
                {conflicts.map((record) => (
                  <ConflictCard
                    key={record.id}
                    record={record}
                    onResolve={(choice) => run(async () => {
                      await resolveVaultConflict(record.id, choice)
                      return 'Conflict resolved. Sync to push the choice.'
                    })}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <>
            <input
              type="password"
              className="rounded border px-2 py-1 font-mono text-sm"
              placeholder="Passphrase or recovery key"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="rounded-lg border px-3 py-1 text-sm" disabled={busy || secret.length === 0} onClick={() => run(async () => {
              const outcome = await unlockVaultSession(secret, driveVaultTransport())
              setSecret('')
              return UNLOCK_MESSAGES[outcome]
            })}>
              Unlock or create vault
            </button>
          </>
        )}
        <p role="status" className="text-xs">{message}</p>
      </div>
    </SettingsRow>
  )
}
