import { useState } from 'react'
import {
  MAX_EXTRA_TIME_ZONES,
  parseExtraTimeZoneInput,
  type ThemeMode,
  type WeekHourDisplay,
} from '@continuum/shared'
import { textMatches } from './settingsCatalog'
import { SettingsFieldSelect, SettingsRow } from './settingsUi'
import type { SettingsSectionProps } from './settingsTypes'

/** Comma-separated IANA zones; saved on blur. Remounted (via key) whenever the saved list changes. */
function ExtraTimeZonesField({
  zones,
  onSave,
}: {
  zones: string[]
  onSave: (zones: string[]) => void
}) {
  const [draft, setDraft] = useState(zones.join(', '))
  const [rejected, setRejected] = useState<string[]>([])
  return (
    <div className="flex flex-col gap-1">
      <input
        aria-label="Extra time zones"
        className="w-full rounded border border-[var(--cc-border)] cc-native-field px-1"
        placeholder="Europe/Paris, Asia/Tokyo"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const { zones: next, rejected: bad } = parseExtraTimeZoneInput(draft)
          setRejected(bad)
          onSave(next)
          setDraft(next.join(', '))
        }}
      />
      <span className="text-[11px] opacity-70">
        Up to {MAX_EXTRA_TIME_ZONES} IANA zones. Each gets a ruler in Rolling Week.
        {rejected.length > 0 ? ` Ignored: ${rejected.join(', ')}` : ''}
      </span>
    </div>
  )
}

export function SettingsAppearance({ form, query }: SettingsSectionProps) {
  const show = (...labels: string[]) => textMatches(query, ...labels)
  return (
    <div className="space-y-3">
      {show('Extra time zones', 'time zone', 'timezone', 'ruler', 'world clock') ? (
        <SettingsRow label="Extra time zones" column>
          <ExtraTimeZonesField
            key={form.settings.extraTimeZones.join('|')}
            zones={form.settings.extraTimeZones}
            onSave={(zones) => form.persistSettings({ extraTimeZones: zones })}
          />
        </SettingsRow>
      ) : null}
      {show('Theme', 'appearance', 'dark', 'light') ? (
        <SettingsRow label="Theme">
          <SettingsFieldSelect
            value={form.settings.themeMode}
            onChange={(v) => form.persistSettings({ themeMode: v as ThemeMode })}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System ({form.resolvedTheme})</option>
          </SettingsFieldSelect>
        </SettingsRow>
      ) : null}
      {show('24-hour time', 'time', 'clock') ? (
        <SettingsRow label="24-hour time">
          <input
            type="checkbox"
            checked={form.settings.use24HourFormat}
            onChange={(e) => form.persistSettings({ use24HourFormat: e.target.checked })}
          />
        </SettingsRow>
      ) : null}
      {show('Week hours', 'fit 24', 'scroll', 'week grid') ? (
        <SettingsRow label="Week hours">
          <SettingsFieldSelect
            value={form.settings.weekHourDisplay}
            onChange={(v) => form.persistSettings({ weekHourDisplay: v as WeekHourDisplay })}
          >
            <option value="scroll">Scroll (full day)</option>
            <option value="fit24">Fit 24 hours</option>
          </SettingsFieldSelect>
        </SettingsRow>
      ) : null}
      {show('Redact titles', 'screenshots', 'privacy') ? (
        <SettingsRow label="Redact titles in screenshots">
          <input
            type="checkbox"
            checked={form.settings.redactTitlesInScreenshots}
            onChange={(e) => form.persistSettings({ redactTitlesInScreenshots: e.target.checked })}
          />
        </SettingsRow>
      ) : null}
    </div>
  )
}
