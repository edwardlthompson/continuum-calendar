import { SettingsAppLock } from './SettingsAppLock'
import { SettingsRecoveryKey } from './SettingsRecoveryKey'
import { SettingsEncryptedSync } from './SettingsEncryptedSync'
import { SettingsSyncHealth } from './SettingsSyncHealth'
import { getLocalEventsSyncDiagnostics } from '../services/localEventsSync'
import { loadIcsSubscriptions } from '../services/icsSubscribe'
import { loadCalDavAccounts } from '../services/caldav'
import type { SyncSourceInput } from '../services/syncHealth'

/** Builds the sync-health rows from data the app already persists. CalDAV keeps no timestamp, so it reports unknown. */
/** Normalizes the form's mixed sync timestamp (string | number | Date) to an ISO string, or null when absent/invalid. */
function syncedIso(v: string | number | Date | null | undefined): string | null {
  if (v == null) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

function syncSources(form: { signedIn: boolean; settings: { useGoogleCalendar: boolean }; lastSyncedAt?: string | number | Date | null; lastSyncError?: string | null }): SyncSourceInput[] {
  const drive = getLocalEventsSyncDiagnostics()
  return [
    {
      id: 'google',
      label: 'Google Calendar',
      enabled: form.signedIn && form.settings.useGoogleCalendar,
      lastSyncedAt: syncedIso(form.lastSyncedAt),
      lastError: form.lastSyncError ?? null,
    },
    {
      id: 'drive',
      label: 'Local events (Drive peer sync)',
      enabled: form.signedIn,
      pending: drive.tombstones + (drive.pendingPush ? 1 : 0),
    },
    { id: 'caldav', label: 'CalDAV', enabled: loadCalDavAccounts().length > 0 },
    ...loadIcsSubscriptions().map((s) => ({
      id: `ics:${s.id}`,
      label: `ICS · ${s.displayName}`,
      enabled: true,
      lastSyncedAt: s.lastFetchedAt ?? null,
      lastError: s.lastError ?? null,
    })),
  ]
}
import { isBirthdayCalendarEntry } from '@continuum/shared'
import { isGoogleConfigured } from '../auth/googleAuth'
import { queueGoogleTasksScope } from '../services/googleTasksMap'
import { humanizeOAuthFailure, isInsufficientDriveScope } from '../auth/oauthErrors'
import { getSettingsSyncError } from '../services/settingsSync'
import { saveCalendars } from '../data/localStore'
import { textMatches } from './settingsCatalog'
import { SettingsRow } from './settingsUi'
import type { SettingsSectionProps } from './settingsTypes'

export function SettingsAccount({ form, query }: SettingsSectionProps) {
  const show = (...labels: string[]) => textMatches(query, ...labels)
  const googleReady = isGoogleConfigured()
  const syncError = getSettingsSyncError()
  const showSyncError = Boolean(syncError && !isInsufficientDriveScope(syncError))

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--cc-muted)]">
        {form.authStatus === 'signed-in'
          ? 'Signed in with Google'
          : form.authStatus === 'needs-reauth'
            ? 'Google sign-in expired — events stay on this PC'
            : 'Not signed in'}
        {form.lastSyncedAt ? ` · last sync ${new Date(form.lastSyncedAt).toLocaleTimeString()}` : ''}
      </p>
      {form.needsDriveReconnect ? (
        <p className="text-xs text-[var(--cc-muted)]">
          Sign in again so settings can sync to your phone.
        </p>
      ) : showSyncError ? (
        <p className="text-xs text-red-500">
          Settings sync: {humanizeOAuthFailure(syncError ?? '')}
        </p>
      ) : form.signedIn ? (
        <p className="text-xs text-[var(--cc-muted)]">Settings also sync to your phone</p>
      ) : (
        <p className="text-xs text-[var(--cc-muted)]">
          Sign in to use Google Calendar and sync with your phone
        </p>
      )}
      {!googleReady ? (
        <p className="text-xs text-[var(--cc-muted)]">Sign-in is not available in this build.</p>
      ) : null}
      {form.authStatus !== 'signed-in' || form.needsDriveReconnect ? (
        <>
          {form.authStatus === 'needs-reauth' ? (
            <p className="text-sm font-medium text-[var(--cc-brand-now)]">
              Sign in again. Edits you already made are still on this computer.
            </p>
          ) : null}
          <button
            type="button"
            className="cc-btn-accent w-full disabled:opacity-60"
            aria-label={
              form.authStatus === 'needs-reauth' || form.needsDriveReconnect
                ? 'Sign in again'
                : 'Sign in with Google'
            }
            disabled={Boolean(form.signInPending)}
            onClick={() => form.onSignIn()}
          >
            {form.signInPending
              ? 'Opening Google…'
              : form.needsDriveReconnect
                ? 'Enable phone settings sync'
                : form.authStatus === 'needs-reauth'
                  ? 'Sign in again'
                  : 'Sign in with Google'}
          </button>
        </>
      ) : null}
      {show('App lock', 'PIN', 'privacy', 'idle') ? <SettingsAppLock /> : null}
      {show('Recovery key', 'encryption', 'e2ee', 'privacy', 'key') ? <SettingsRecoveryKey /> : null}
      {show('Encrypted sync', 'vault', 'conflict', 'encryption', 'e2ee', 'sync', 'drive') ? <SettingsEncryptedSync /> : null}
      {show('Sync health', 'status', 'sync', 'drive', 'caldav', 'ics') ? (
        <SettingsSyncHealth sources={syncSources(form)} />
      ) : null}
      {show('Offline only', 'Privacy', 'network', 'sync') ? (
        <SettingsRow
          label="Offline only"
          title="Stops all network sync: Google, Drive peer sync, CalDAV and ICS subscriptions. Local calendars keep working."
        >
          <input
            type="checkbox"
            checked={form.settings.offlineOnly}
            onChange={(e) => form.persistSettings({ offlineOnly: e.target.checked })}
          />
        </SettingsRow>
      ) : null}
      {show('Use Google Calendar', 'Google', 'privacy') ? (
        <SettingsRow
          label="Use Google Calendar"
          title="When off, Continuum uses local calendars only."
        >
          <input
            type="checkbox"
            checked={form.settings.useGoogleCalendar}
            onChange={(e) => form.persistSettings({ useGoogleCalendar: e.target.checked })}
          />
        </SettingsRow>
      ) : null}
      {form.signedIn && show('tasks', 'Google') ? (
        <SettingsRow label="Google Tasks" title="Optional. Connect Tasks separately from Calendar.">
          {form.tasksConnected ? (
            <span className="text-xs text-[var(--cc-muted)]">Connected</span>
          ) : (
            <button
              type="button"
              className="cc-btn-accent disabled:opacity-60"
              disabled={Boolean(form.signInPending)}
              onClick={() => {
                queueGoogleTasksScope()
                form.onConnectTasks?.()
              }}
            >
              Connect Google Tasks
            </button>
          )}
        </SettingsRow>
      ) : null}
      {show('birthdays', 'Google', 'contacts') ? (
        <SettingsRow
          label="Show Google automated birthdays"
          title="Hides Google Contacts automated birthday events only. Manual yearly birthday events stay."
        >
          <input
            type="checkbox"
            checked={form.settings.showContactBirthdays}
            onChange={(e) => {
              const showBday = e.target.checked
              const nextCals = form.calendars.map((c) =>
                isBirthdayCalendarEntry(c) ? { ...c, visible: showBday } : c,
              )
              form.setCalendars(nextCals)
              saveCalendars(nextCals)
              form.persistSettings({ showContactBirthdays: showBday })
            }}
          />
        </SettingsRow>
      ) : null}
    </div>
  )
}
