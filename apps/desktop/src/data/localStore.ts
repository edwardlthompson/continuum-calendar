import type { CalendarEvent, CalendarListEntry, SyncCursor } from '@continuum/shared'
import { logicalCalendarId } from '@continuum/shared'
import { diffEventWrites, eventKey, eventOverlapsWindow, planHydrate } from './eventMirror'
import { openEventDb, readAllStored, readOverlappingStored, writeStored } from './eventDb'

const EVENTS_KEY = 'continuum.events.v1'
const CALS_KEY = 'continuum.calendars.v1'
const CURSOR_KEY = 'continuum.syncCursors.v1'
const CHANNEL_NAME = 'continuum-events'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

/*
 * Events live in an in-memory mirror that is written through to IndexedDB. Reads stay
 * synchronous; writes only diff against the last persisted state, so the main thread never
 * re-serialises the whole calendar. If IndexedDB is unavailable, the mirror falls back to the
 * old localStorage array. Call `hydrateLocalStore()` once before rendering.
 */
let mirror: CalendarEvent[] = []
let persisted = new Map<string, CalendarEvent>()
let db: IDBDatabase | null = null
let writeChain: Promise<void> = Promise.resolve()
let channel: BroadcastChannel | null = null

function reportWriteError(err: unknown): void {
  console.warn('[continuum] event store write failed', err)
}

async function reloadFromDb(): Promise<void> {
  if (!db) return
  const rows = await readAllStored(db)
  mirror = rows.map((r) => r.event)
  persisted = new Map(rows.map((r) => [r.key, r.event]))
}

function commit(next: CalendarEvent[]): void {
  const diff = diffEventWrites(persisted, next)
  if (diff.puts.length === 0 && diff.deletes.length === 0) return
  if (!db) {
    writeJson(EVENTS_KEY, next)
    return
  }
  for (const row of diff.puts) persisted.set(row.key, row.event)
  for (const key of diff.deletes) persisted.delete(key)
  const database = db
  writeChain = writeChain
    .then(() => writeStored(database, diff.puts, diff.deletes))
    .then(() => channel?.postMessage('changed'))
    .catch((err) => {
      reportWriteError(err)
      // Forget the failed puts so the next save diffs them again.
      for (const row of diff.puts) persisted.delete(row.key)
    })
}

export function loadEvents(): CalendarEvent[] {
  return [...mirror]
}

export function saveEvents(events: CalendarEvent[]): void {
  mirror = [...events]
  commit(mirror)
}

/** Opens IndexedDB, migrates the legacy localStorage array once, and loads the mirror. */
export async function hydrateLocalStore(): Promise<void> {
  try {
    db = await openEventDb()
    const rows = await readAllStored(db)
    const legacy = readJson<CalendarEvent[]>(EVENTS_KEY, [])
    const plan = planHydrate(rows.length, legacy.length)
    if (plan === 'migrate-legacy') {
      await writeStored(db, diffEventWrites(new Map(), legacy).puts, [])
      localStorage.removeItem(EVENTS_KEY)
      mirror = legacy
    } else {
      mirror = rows.map((r) => r.event)
    }
    persisted = new Map(mirror.map((e) => [eventKey(e), e]))
    channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME)
    // Other windows (e.g. the tray flyout) write to the same database; reload when they do.
    if (channel) channel.onmessage = () => {
      writeChain = writeChain.then(reloadFromDb).catch(reportWriteError)
    }
  } catch (err) {
    console.warn('[continuum] IndexedDB unavailable; using localStorage for events', err)
    db = null
    mirror = readJson<CalendarEvent[]>(EVENTS_KEY, [])
    persisted = new Map()
  }
}

/** Events overlapping [minMs, maxMs). Uses the start-date index when IndexedDB is available. */
export async function readEventsOverlapping(minMs: number, maxMs: number): Promise<CalendarEvent[]> {
  await writeChain
  if (!db) return loadEvents().filter((e) => eventOverlapsWindow(e, minMs, maxMs))
  return (await readOverlappingStored(db, minMs, maxMs)).map((r) => r.event)
}

export function upsertEvents(incoming: CalendarEvent[], deletedIds: string[] = []): CalendarEvent[] {
  const map = new Map(loadEvents().map((e) => [eventKey(e), e]))
  for (const id of deletedIds) {
    for (const key of [...map.keys()]) {
      if (key.endsWith(`:${id}`)) map.delete(key)
    }
  }
  for (const e of incoming) {
    map.set(eventKey(e), e)
  }
  const next = [...map.values()]
  saveEvents(next)
  return next
}

/**
 * Full Google window pull: upsert fetched rows and drop local Google events for this
 * calendar that overlap the window but are no longer returned (deleted on another device).
 */
export function replaceGoogleEventsInWindow(
  calendarId: string,
  fetched: CalendarEvent[],
  timeMin: Date,
  timeMax: Date,
  aliasCalendarIds: string[] = [],
): CalendarEvent[] {
  const calIds = new Set([calendarId, ...aliasCalendarIds].filter(Boolean))
  const fetchedIds = new Set(fetched.map((e) => e.id))
  const minMs = timeMin.getTime()
  const maxMs = timeMax.getTime()
  const staleIds: string[] = []
  for (const e of loadEvents()) {
    if (e.source !== 'google' || !calIds.has(e.calendarId)) continue
    if (fetchedIds.has(e.id)) continue
    if (eventOverlapsWindow(e, minMs, maxMs)) staleIds.push(e.id)
  }
  return upsertEvents(fetched, staleIds)
}

export function deleteLocalEvent(calendarId: string, eventId: string, source?: string): CalendarEvent[] {
  const next = loadEvents().filter(
    (e) => !(e.id === eventId && e.calendarId === calendarId && (source ? e.source === source : true)),
  )
  saveEvents(next)
  return next
}

export function loadCalendars(): CalendarListEntry[] {
  const existing = readJson<CalendarListEntry[]>(CALS_KEY, [])
  if (existing.length) return existing
  const seed: CalendarListEntry[] = [
    {
      id: 'primary',
      accountId: 'google-default',
      displayName: 'Google Primary',
      color: '#0f6e8c',
      visible: true,
      writable: true,
      source: 'google',
      logicalId: logicalCalendarId('google', 'primary'),
    },
    {
      id: 'local-default',
      accountId: 'local',
      displayName: 'Local',
      color: '#5b6b82',
      visible: true,
      writable: true,
      source: 'local',
      logicalId: logicalCalendarId('local', 'local-default'),
    },
    {
      id: 'holidays',
      accountId: 'holidays',
      displayName: 'Holidays',
      color: '#c45c26',
      visible: true,
      writable: false,
      source: 'holidays',
      logicalId: logicalCalendarId('holidays', 'holidays'),
    },
  ]
  writeJson(CALS_KEY, seed)
  return seed
}

export function saveCalendars(calendars: CalendarListEntry[]): void {
  writeJson(CALS_KEY, calendars)
}

export function loadCursors(): SyncCursor[] {
  return readJson(CURSOR_KEY, [])
}

export function saveCursor(cursor: SyncCursor): void {
  const all = loadCursors().filter((c) => c.calendarId !== cursor.calendarId || c.source !== cursor.source)
  all.push(cursor)
  writeJson(CURSOR_KEY, all)
}

export function mockSeedEvents(): CalendarEvent[] {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const d = new Date(startOfToday)
    d.setDate(d.getDate() + dayOffset)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString()
  }
  return [
    {
      id: 'mock-1',
      calendarId: 'local-default',
      source: 'local',
      title: 'Focus block',
      start: at(0, 10),
      end: at(0, 11, 30),
      reminders: [{ minutes: 10, method: 'popup' }],
    },
    {
      id: 'mock-2',
      calendarId: 'primary',
      source: 'google',
      title: 'Team sync',
      start: at(1, 14),
      end: at(1, 15),
      attendees: [{ email: 'teammate@example.com', displayName: 'Teammate' }],
      reminders: [{ minutes: 10, method: 'popup' }],
    },
    {
      id: 'mock-3',
      calendarId: 'local-default',
      source: 'local',
      title: 'Doctor',
      start: at(3, 9),
      end: at(3, 10),
      reminders: [{ minutes: 60, method: 'popup' }],
    },
  ]
}

export function ensureSeededEvents(): CalendarEvent[] {
  const existing = loadEvents()
  if (existing.length) return existing
  const seed = mockSeedEvents()
  saveEvents(seed)
  return seed
}
