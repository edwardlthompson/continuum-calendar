import { useState } from 'react'
import { generateRecoveryKey, validateRecoveryKey } from '@continuum/core'
import { checkRecoveryKeyInput, recoveryKeyFingerprint, type RecoveryKeyVerdict } from './recoveryKeyCheck'
import { SettingsRow } from './settingsUi'

/**
 * Recovery key export and verification. Checks the key's checksum only: there is no encrypted
 * data on this device yet, so nothing is re-encrypted or unlocked by it.
 */
export function SettingsRecoveryKey() {
  const [draft, setDraft] = useState('')
  const [verdict, setVerdict] = useState<RecoveryKeyVerdict>({ status: 'empty' })
  const [generated, setGenerated] = useState<string | null>(null)

  async function onCheck() {
    setVerdict(await checkRecoveryKeyInput(draft, validateRecoveryKey))
  }

  async function onGenerate() {
    setGenerated(await generateRecoveryKey())
  }

  return (
    <SettingsRow
      label="Recovery key"
      title="A printable key that can restore access to encrypted data. Store it offline. Continuum cannot recover it for you."
    >
      <div className="flex flex-col gap-2">
        <button type="button" className="rounded-lg border px-3 py-1 text-sm" onClick={onGenerate}>
          Generate new recovery key
        </button>
        {generated ? (
          <p className="font-mono text-sm break-all" data-testid="recovery-key-generated">
            {generated}
          </p>
        ) : null}
        <label className="flex flex-col gap-1 text-sm">
          Check a recovery key
          <input
            className="rounded border px-2 py-1 font-mono"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setVerdict({ status: 'empty' })
            }}
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <button type="button" className="rounded-lg border px-3 py-1 text-sm" onClick={onCheck}>
          Check key
        </button>
        <p role="status" className="text-sm">
          {verdict.status === 'valid'
            ? `Valid recovery key (${recoveryKeyFingerprint(verdict.key)}).`
            : verdict.status === 'invalid'
              ? 'Not a valid recovery key. Check for typos.'
              : ''}
        </p>
      </div>
    </SettingsRow>
  )
}
