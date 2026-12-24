import { openExternal } from '../about/openExternal'
import { invoke } from '@tauri-apps/api/core'
import { SettingsRow } from './settingsUi'
import { updateStatusMessage } from './updateStatusMessage'
import type { SettingsSectionProps } from './settingsTypes'

export function SettingsAbout({ form, query }: SettingsSectionProps) {
  const version = '1.0.0' // In production, this would be read from package.json or tauri.conf.json
  const githubUrl = 'https://github.com/edwardlthompson/continuum-calendar'
  const donationUrl = 'https://github.com/sponsors/edwardlthompson'
  void query // Suppress unused var warning

  return (
    <div className="space-y-4">
      <SettingsRow label="Version">
        <span className="font-mono text-xs bg-[var(--cc-border)] px-1 rounded">{version}</span>
      </SettingsRow>

      <SettingsRow label="Project">
        <button
          type="button"
          className="text-[var(--cc-accent)] hover:underline"
          onClick={() => openExternal(githubUrl)}
        >
          GitHub Repository
        </button>
      </SettingsRow>

      <SettingsRow label="Support">
        <button
          type="button"
          className="text-[var(--cc-accent)] hover:underline"
          onClick={() => openExternal(donationUrl)}
        >
          Donate / Sponsor
        </button>
      </SettingsRow>

      <SettingsRow label="Updates">
        <button
          type="button"
          className="rounded bg-[var(--cc-accent)] px-2 py-0.5 text-xs text-white hover:opacity-90"
          onClick={async () => {
            form.flash('Checking for updates...')
            try {
              const result = await invoke('check_for_updates')
              form.flash(updateStatusMessage(result))
            } catch (e) {
              form.flash('Update check failed: ' + e)
            }
          }}
        >
          Check for Updates
        </button>
      </SettingsRow>
    </div>
  )
}
