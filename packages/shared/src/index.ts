export type { ThemeMode } from './theme.js'
export { THEME_MODES, resolveTheme } from './theme.js'
export type {
  CalendarAttendee,
  CalendarEvent,
  EventReminder,
  FreeSlot,
  AgendaDaySection,
} from './events.js'
export type { ContactSummary } from './contacts.js'
export type { GoogleOAuthTokens } from './oauth.js'
export {
  GOOGLE_SCOPES,
  GOOGLE_SCOPE_STRING,
  GOOGLE_DESKTOP_SIGNIN_SCOPE,
  isTokenExpired,
} from './oauth.js'
export type { CalendarSource, CalendarAccount, CalendarListEntry, SyncCursor } from './calendars.js'
export { logicalCalendarId } from './calendars.js'
export type {
  CalendarNotifyPrefs,
  ContinuumSettings,
  ContinuumSettingsEnvelope,
  SettingsUpdatedBy,
  WeekHourDisplay,
  WorkingHours,
} from './settings.js'
export {
  SETTINGS_SCHEMA_VERSION,
  SETTINGS_APP_DATA_FILENAME,
  SETTINGS_APP_DATA_PREV_FILENAME,
  LOCAL_EVENTS_APP_DATA_FILENAME,
  LOCAL_EVENTS_SCHEMA_VERSION,
  defaultCalendarNotifyPrefs,
  defaultContinuumSettings,
  defaultSettingsEnvelope,
  networkSyncAllowed,
  normalizeCalendarNotifyPrefs,
  normalizeFirstDayOfWeek,
  normalizeWeekHourDisplay,
  resolveCalendarNotifyPrefs,
} from './settings.js'
export type { ContinuumLocalEventsEnvelope, LocalEventTombstone } from './localEvents.js'
export {
  emptyLocalEventsEnvelope,
  eventKey,
  filterContinuumOwnedCalendars,
  filterContinuumOwnedEvents,
  mergeLocalEventsPayload,
  isValidLocalEventsEnvelope,
} from './localEvents.js'
export {
  hashSettings,
  mergeSettings,
  prepareSettingsWrite,
  shouldApplyRemote,
  isValidEnvelope,
  decidePeerReconcile,
} from './settingsSync.js'
export type { PeerReconcileAction } from './settingsSync.js'
export {
  collapseEmptyAgendaSections,
} from './agendaFold.js'
export {
  buildAgendaSections,
  dayHasTimedEvents,
  dayShouldShowOpen,
  eventEndMs,
  isAllDayEvent,
  isEventPast,
  localDateKey,
  splitDayEventsAtNow,
  todayAgendaPhase,
  workingHoursEndMs,
} from './agenda.js'
export type { TodayAgendaPhase } from './agenda.js'
export { formatAgendaSectionTitle, CONTINUUM_OPEN_DAY_COLOR } from './agendaHeaders.js'
export {
  detectConflicts,
  eventOccurrenceKey,
  isTimedBusyEvent,
  conflictsForEvent,
  suggestConflictFreeTime,
  isCrossSourceConflict,
  crossSourceConflicts,
  formatConflictSources,
  uniqueConflictDates,
  peekNextConflictDate,
  earliestConflictTimeOnDate,
} from './conflicts.js'
export type { EventConflict, ConflictCandidate, ConflictDetectOptions } from './conflicts.js'
export { proposeMeetingTimes } from './proposeTimes.js'
export {
  isBirthdayCalendarLabel,
  isBirthdayCalendarEntry,
  isContactBirthdayEvent,
} from './birthdays.js'
export type { MonthlyMode, RepeatFreq } from './recurrence.js'
export type { RecurrenceEditScope } from './recurrenceExpand.js'
export {
  dayBefore,
  freqFromRrule,
  monthlyModeFromRrule,
  occurrenceDateKey,
  rruleFromFreq,
  rruleFromParts,
  seriesEventId,
  untilFromRrule,
} from './recurrence.js'
export { applyRecurrenceEdit, expandRecurringEvents } from './recurrenceExpand.js'
export { nextRemainingTickMs, remainingTodayCount } from './todayBadge.js'
export { parseQuickAdd, type QuickAddResult } from './quickAdd.js'
export { yearDensity, densityLevel, type YearDensity } from './yearDensity.js'
export { eventMatchesQuery, collectTags } from './eventFilter.js'
export {
  applyTemplate,
  parseTemplates,
  templateFromDraft,
  addEventTemplate,
  removeEventTemplate,
  serializeTemplates,
  MAX_EVENT_TEMPLATES,
  type EventTemplate,
  type TemplateDraft,
  type TemplateInput,
} from './eventTemplates.js'
export {
  addSavedFilter,
  MAX_SAVED_FILTERS,
  parseSavedFilters,
  removeSavedFilter,
  savedFilterId,
  serializeSavedFilters,
  type SavedFilter,
} from './savedFilters.js'
export { timeZoneRuler, zoneOffsetMinutes, type RulerRow } from './timeZoneRuler.js'
export {
  MAX_EXTRA_TIME_ZONES,
  isKnownTimeZone,
  normalizeExtraTimeZones,
  parseExtraTimeZoneInput,
  rulerZoneList,
} from './extraTimeZones.js'
