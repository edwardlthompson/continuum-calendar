import type {
  CalendarEvent,
  CalendarListEntry,
  CalendarNotifyPrefs,
  ContinuumSettings,
} from '@continuum/shared'
import type { GoogleAuthStatus } from '../auth/authSession'
import type { UndoEntry } from '../services/undoStack'
import type { HolidayPackId } from '../services/holidayPacks'
import type { CloseTarget, MinimizeTarget, WindowBehavior } from '../services/windowBehavior'

export type SettingsFormModel = {
  query: string
  onQuery: (q: string) => void
  settings: ContinuumSettings
  persistSettings: (patch: Partial<ContinuumSettings>, toast?: string) => void
  applySettings: (next: ContinuumSettings, toast?: string) => void
  authStatus: GoogleAuthStatus
  signedIn: boolean
  signInPending?: boolean
  /** Signed in with Calendar but missing Drive App Data — needs Sign in again. */
  needsDriveReconnect?: boolean
  resolvedTheme: string
  lastSyncedAt: string | number | Date | null | undefined
  lastSyncError: string | null | undefined
  onSignIn: () => void
  /** Incremental OAuth for Google Tasks (KB-028: not part of default Sign in). */
  onConnectTasks?: () => void
  tasksConnected?: boolean
  windowBehavior: WindowBehavior
  setWindowBehavior: (next: WindowBehavior) => void
  startAtLogin: boolean
  setStartAtLogin: (on: boolean) => void
  holidayPack: HolidayPackId
  setHolidayPack: (id: HolidayPackId) => void
  calendars: CalendarListEntry[]
  displayCalendars: CalendarListEntry[]
  setCalendars: (next: CalendarListEntry[]) => void
  onToggleCalendar: (id: string, visible: boolean) => void
  onSetDefaultWrite: (logicalId: string) => void
  onNotifyPrefsChange: (logicalId: string, prefs: CalendarNotifyPrefs) => void
  visibleEvents: CalendarEvent[]
  setEvents: (next: CalendarEvent[]) => void
  flash: (msg: string) => void
  /** Records an undoable change in the app-wide undo stack (Ctrl+Z). */
  pushUndo?: (entry: UndoEntry) => void
  onToggleNotifications: (on: boolean) => void
  onImportIcs: (file: File) => void
  onOpenCalendarLink: () => void
  onSubscribeIcs: () => void
  onAddCalDav: () => void
}

export type SettingsSectionProps = {
  form: SettingsFormModel
  query: string
}

export type { CloseTarget, MinimizeTarget }
