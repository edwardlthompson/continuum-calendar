import { useState } from 'react'
import { generateRecoveryKey, validateRecoveryKey } from '@continuum/core'
import { checkRecoveryKeyInput, recoveryKeyFingerprint, type RecoveryKeyVerdict } from './recoveryKeyCheck'
import { SettingsRow } from './settingsUi'
import {
  driveVaultTransport,
  getVaultStatus,
  rotateVaultSecret,
  unlockVaultSession,
} from '../services/encryptedSync/vaultSession'

/**
 * Recovery key generation, checksum verification, and direct vault unlock / key rotation.
 * A recovery key is a full-strength vault secret accepted by both `unlockVaultSession` and
 * `rotateVaultSecret`.
 */
export function SettingsRecoveryKey() {
  const [draft, setDraft] = useState('')
  const [verdict, setVerdict] = useState<RecoveryKeyVerdict>({ status: 'empty' })
  const [generated, setGenerated] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const vault = getVaultStatus()

  async function onCheck() {
    setActionMsg('')
    setVerdict(await checkRecoveryKeyInput(draft, validateRecoveryKey))
  }

  async function onGenerate() {
    setActionMsg('')
    setGenerated(await generateRecoveryKey())
  }

  async function applyKeyToVault(key: string, mode: 'unlock' | 'rotate') {
    setBusy(true)
    setActionMsg('')
    try {
      const transport = driveVaultTransport()
      if (mode === 'rotate') {
        await rotateVaultSecret(key, transport)
        setActionMsg('Vault rotated to this recovery key. Store it safely offline.')
      } else {
        const outcome = await unlockVaultSession(key, transport)
        setActionMsg(
          outcome === 'wrong-secret'
            ? 'That recovery key does not open the current vault.'
            : outcome === 'created'
              ? 'New encrypted vault created with this recovery key.'
              : 'Vault unlocked with recovery key.',
        )
      }
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Vault action failed')
    } finally {
      setBusy(false)
    }
  }

  const activeKey = verdict.status === 'valid' ? verdict.key : generated

  return (
    <SettingsRow
      label="Recovery key"
      title="A printable key that can restore access to encrypted data. Store it offline. Continuum cannot recover it for you."
    >
      <div className="flex flex-col gap-2">
        <button type="button" className="rounded-lg border px-3 py-1 text-sm" disabled={busy} onClick={onGenerate}>
          Generate new recovery key
        </button>
        {generated ? (
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-sm break-all" data-testid="recovery-key-generated">
              {generated}
            </p>
            {vault.unlocked ? (
              <button
                type="button"
                className="self-start rounded-lg border px-3 py-1 text-xs"
                disabled={busy}
                onClick={() => void applyKeyToVault(generated, 'rotate')}
              >
                Rotate vault to this recovery key
              </button>
            ) : null}
          </div>
        ) : null}
        <label className="flex flex-col gap-1 text-sm">
          Check or use a recovery key
          <input
            className="rounded border px-2 py-1 font-mono"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setVerdict({ status: 'empty' })
              setActionMsg('')
            }}
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-lg border px-3 py-1 text-sm" disabled={busy} onClick={onCheck}>
            Check key
          </button>
          {activeKey && !vault.unlocked ? (
            <button
              type="button"
              className="rounded-lg border px-3 py-1 text-sm"
              disabled={busy}
              onClick={() => void applyKeyToVault(activeKey, 'unlock')}
            >
              Unlock vault with key
            </button>
          ) : null}
        </div>
        <p role="status" className="text-sm">
          {actionMsg ||
            (verdict.status === 'valid'
              ? `Valid recovery key (${recoveryKeyFingerprint(verdict.key)}).`
              : verdict.status === 'invalid'
                ? 'Not a valid recovery key. Check for typos.'
                : '')}
        </p>
      </div>
    </SettingsRow>
  )
}
