import type {
  CalendarEvent,
  CalendarListEntry,
  EventReminder,
  GoogleOAuthTokens,
} from '@continuum/shared'
import { logicalCalendarId } from '@continuum/shared'
import { assertNetworkSyncAllowed } from './networkGate'
import { ensureFreshTokens } from '../auth/googleAuth'
import { applySeriesHydration, inferGoogleSeriesId } from './googleSeriesEdit'
import { fetchWithBackoff } from './httpRetry'
import { LruMap } from './lruMap'

const CALENDAR_BASE = 'https://www.googleapis.com/calendar/v3'
const PEOPLE_BASE = 'https://people.googleapis.com/v1'

async function authHeaders(): Promise<Headers> {
  assertNetworkSyncAllowed()
  const tokens = await ensureFreshTokens()
  if (!tokens) throw new Error('Not authenticated with Google')
  const headers = new Headers()
  headers.set('Authorization', `Bearer ${tokens.accessToken}`)
  return headers
}

function mapReminders(raw: Record<string, unknown>): EventReminder[] | undefined {
  const reminders = raw.reminders as { overrides?: Array<{ minutes?: number; method?: string }> } | undefined
  const overrides = reminders?.overrides
  if (!overrides?.length) return undefined
  return overrides.map((o) => ({
    minutes: o.minutes ?? 10,
    method: (o.method as EventReminder['method']) ?? 'popup',
  }))
}

function mapGoogleEvent(raw: Record<string, unknown>, calendarId: string): CalendarEvent {
  const startObj = (raw.start ?? {}) as { dateTime?: string; date?: string }
  const endObj = (raw.end ?? {}) as { dateTime?: string; date?: string }
  const attendees = Array.isArray(raw.attendees)
    ? (raw.attendees as Array<Record<string, unknown>>).map((a) => ({
        email: String(a.email ?? ''),
        displayName: a.displayName ? String(a.displayName) : undefined,
        responseStatus: a.responseStatus as
          | 'needsAction'
          | 'declined'
          | 'tentative'
          | 'accepted'
          | undefined,
        optional: Boolean(a.optional),
      }))
    : undefined

  const eventType = raw.eventType ? String(raw.eventType) : 'default'
  const visibilityRaw = raw.visibility ? String(raw.visibility) : 'default'
  const visibility =
    visibilityRaw === 'public' || visibilityRaw === 'private' ? visibilityRaw : 'default'
  const recurrence = Array.isArray(raw.recurrence)
    ? (raw.recurrence as unknown[]).map((r) => String(r))
    : undefined
  const startTz = (startObj as { timeZone?: string }).timeZone
  return {
    id: String(raw.id),
    calendarId,
    title: String(raw.summary ?? '(No title)'),
    description: raw.description ? String(raw.description) : undefined,
    location: raw.location ? String(raw.location) : undefined,
    start: startObj.dateTime ?? startObj.date ?? '',
    end: endObj.dateTime ?? endObj.date ?? '',
    allDay: Boolean(startObj.date && !startObj.dateTime),
    attendees,
    reminders: mapReminders(raw),
    source: 'google',
    etag: raw.etag ? String(raw.etag) : undefined,
    updated: raw.updated ? String(raw.updated) : undefined,
    htmlLink: raw.htmlLink ? String(raw.htmlLink) : undefined,
    busy: raw.transparency !== 'transparent' && eventType !== 'birthday',
    eventType,
    recurrence: recurrence?.length ? recurrence : undefined,
    recurringEventId: inferGoogleSeriesId(
      String(raw.id),
      raw.recurringEventId ? String(raw.recurringEventId) : undefined,
    ),
    timeZone: startTz,
    visibility,
    color: raw.colorId ? googleColorToHex(undefined, String(raw.colorId)) : undefined,
  }
}

function googleEventBody(event: Omit<CalendarEvent, 'id' | 'etag' | 'updated' | 'htmlLink' | 'source'> & {
  id?: string
}) {
  const tz = event.timeZone
  return {
    summary: event.title,
    description: event.description,
    location: event.location,
    start: event.allDay
      ? { date: event.start.slice(0, 10) }
      : { dateTime: event.start, ...(tz ? { timeZone: tz } : {}) },
    end: event.allDay
      ? { date: event.end.slice(0, 10) }
      : { dateTime: event.end, ...(tz ? { timeZone: tz } : {}) },
    attendees: event.attendees?.map((a) => ({
      email: a.email,
      displayName: a.displayName,
      optional: a.optional,
    })),
    reminders: event.reminders?.length
      ? { useDefault: false, overrides: event.reminders.map((r) => ({ method: r.method, minutes: r.minutes })) }
      : { useDefault: true },
    recurrence: event.recurrence,
    transparency: event.busy === false ? 'transparent' : 'opaque',
    visibility: event.visibility ?? 'default',
  }
}

function googleColorToHex(backgroundColor?: string, colorId?: string): string {
  if (backgroundColor && /^#?[0-9a-fA-F]{6}$/.test(backgroundColor)) {
    return backgroundColor.startsWith('#') ? backgroundColor : `#${backgroundColor}`
  }
  // Fallback palette indexed by Google colorId when backgroundColor absent.
  const palette = [
    '#0f6e8c',
    '#7986cb',
    '#33b679',
    '#8e24aa',
    '#e67c73',
    '#f6bf26',
    '#f4511e',
    '#039be5',
    '#616161',
    '#3f51b5',
    '#0b8043',
    '#d50000',
  ]
  const idx = Number(colorId)
  if (Number.isFinite(idx) && idx >= 0) return palette[idx % palette.length] ?? '#0f6e8c'
  return '#0f6e8c'
}

export async function listGoogleCalendars(): Promise<CalendarListEntry[]> {
  const headers = await authHeaders()
  const res = await fetchWithBackoff(() => fetch(`${CALENDAR_BASE}/users/me/calendarList?maxResults=250`, { headers }))
  if (!res.ok) throw new Error(`Calendar list failed: ${res.status}`)
  const data = (await res.json()) as {
    items?: Array<{
      id?: string
      summary?: string
      backgroundColor?: string
      colorId?: string
      accessRole?: string
      selected?: boolean
      primary?: boolean
    }>
  }
  const out: CalendarListEntry[] = []
  for (const item of data.items ?? []) {
    const id = item.id?.trim()
    if (!id) continue
    const writable = item.accessRole === 'owner' || item.accessRole === 'writer'
    out.push({
      id,
      accountId: 'google',
      displayName: item.summary?.trim() || id,
      color: googleColorToHex(item.backgroundColor, item.colorId),
      visible: item.selected !== false,
      writable,
      source: 'google',
      // Invites live on primary; keep a stable logical id across email vs "primary" alias.
      logicalId: item.primary ? logicalCalendarId('google', 'primary') : logicalCalendarId('google', id),
    })
  }
  if (!out.length) {
    out.push({
      id: 'primary',
      accountId: 'google',
      displayName: 'Google Primary',
      color: '#0f6e8c',
      visible: true,
      writable: true,
      source: 'google',
      logicalId: logicalCalendarId('google', 'primary'),
    })
  }
  return out
}

async function fetchAllGoogleEventPages(
  calendarId: string,
  baseParams: URLSearchParams,
): Promise<{ items: Record<string, unknown>[]; nextSyncToken?: string }> {
  const headers = await authHeaders()
  const items: Record<string, unknown>[] = []
  let pageToken: string | undefined
  let nextSyncToken: string | undefined
  // Cap pages so a runaway token cannot hang the UI; 40 × 2500 ≫ normal calendars.
  for (let page = 0; page < 40; page++) {
    const params = new URLSearchParams(baseParams)
    if (pageToken) params.set('pageToken', pageToken)
    const res = await fetchWithBackoff(() =>
      fetch(`${CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params}`, { headers }),
    )
    if (res.status === 410) throw new Error('SYNC_TOKEN_EXPIRED')
    if (!res.ok) throw new Error(`Calendar list failed: ${res.status}`)
    const data = (await res.json()) as {
      items?: Record<string, unknown>[]
      nextPageToken?: string
      nextSyncToken?: string
    }
    items.push(...(data.items ?? []))
    pageToken = data.nextPageToken
    if (data.nextSyncToken) nextSyncToken = data.nextSyncToken
    if (!pageToken) break
  }
  return { items, nextSyncToken }
}

// Bounded so long sessions over huge calendars cannot grow the series cache without limit.
const seriesMasterCache = new LruMap<string, CalendarEvent>(500)

function seriesCacheKey(calendarId: string, eventId: string): string {
  return `${calendarId}\0${eventId}`
}

export async function getGoogleEvent(calendarId: string, eventId: string): Promise<CalendarEvent> {
  const cached = seriesMasterCache.get(seriesCacheKey(calendarId, eventId))
  if (cached) return cached
  const headers = await authHeaders()
  const res = await fetchWithBackoff(() =>
    fetch(`${CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, {
      headers,
    }),
  )
  if (!res.ok) throw new Error(`Calendar get failed: ${res.status}`)
  const mapped = mapGoogleEvent((await res.json()) as Record<string, unknown>, calendarId)
  if (mapped.recurrence?.length && !mapped.recurringEventId) {
    seriesMasterCache.set(seriesCacheKey(calendarId, mapped.id), mapped)
  }
  return mapped
}

async function hydrateGoogleSeries(calendarId: string, events: CalendarEvent[]): Promise<CalendarEvent[]> {
  for (const e of events) {
    if (e.recurrence?.length && !e.recurringEventId) {
      seriesMasterCache.set(seriesCacheKey(calendarId, e.id), e)
    }
  }
  const ids = [...new Set(events.map((e) => e.recurringEventId).filter((id): id is string => Boolean(id)))]
  const masters = new Map<string, CalendarEvent>()
  const missing: string[] = []
  for (const id of ids) {
    const hit = seriesMasterCache.get(seriesCacheKey(calendarId, id))
    if (hit?.recurrence?.length) masters.set(id, hit)
    else missing.push(id)
  }
  for (let i = 0; i < missing.length; i += 6) {
    await Promise.all(
      missing.slice(i, i + 6).map(async (id) => {
        try {
          const m = await getGoogleEvent(calendarId, id)
          if (m.recurrence?.length) masters.set(id, m)
        } catch {
          /* instance remains a one-off until the next sync */
        }
      }),
    )
  }
  return applySeriesHydration(events, masters)
}

export async function listGoogleEvents(
  calendarId: string,
  timeMin: Date,
  timeMax: Date,
): Promise<{ events: CalendarEvent[]; nextSyncToken?: string }> {
  const params = new URLSearchParams({
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '2500',
  })
  const { items, nextSyncToken } = await fetchAllGoogleEventPages(calendarId, params)
  const mapped = items
    .filter((item) => item.status !== 'cancelled')
    .map((item) => mapGoogleEvent(item, calendarId))
  return {
    events: await hydrateGoogleSeries(calendarId, mapped),
    nextSyncToken,
  }
}

export async function syncGoogleEventsIncremental(
  calendarId: string,
  syncToken: string,
): Promise<{ events: CalendarEvent[]; deletedIds: string[]; nextSyncToken?: string }> {
  const params = new URLSearchParams({ syncToken, maxResults: '2500' })
  const { items, nextSyncToken } = await fetchAllGoogleEventPages(calendarId, params)
  const events: CalendarEvent[] = []
  const deletedIds: string[] = []
  for (const item of items) {
    if (item.status === 'cancelled') deletedIds.push(String(item.id))
    else events.push(mapGoogleEvent(item, calendarId))
  }
  return { events: await hydrateGoogleSeries(calendarId, events), deletedIds, nextSyncToken }
}

export async function createGoogleEvent(
  calendarId: string,
  event: Omit<CalendarEvent, 'id' | 'etag' | 'updated' | 'htmlLink' | 'source'>,
): Promise<CalendarEvent> {
  const headers = await authHeaders()
  headers.set('Content-Type', 'application/json')
  const body = googleEventBody(event)
  // POST is not retried: a repeated create after a timeout could duplicate the event.
  const res = await fetch(`${CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Calendar create failed: ${res.status}`)
  return mapGoogleEvent((await res.json()) as Record<string, unknown>, calendarId)
}

/** Create a Google Calendar copy (phone CalDAV path) when Drive App Data is unavailable. */
export async function createGoogleEventCopy(calendarId: string, event: CalendarEvent): Promise<CalendarEvent> {
  const { id: _id, etag: _etag, updated: _updated, htmlLink: _link, source: _source, ...rest } = event
  return createGoogleEvent(calendarId, { ...rest, calendarId })
}

export async function updateGoogleEvent(event: CalendarEvent): Promise<CalendarEvent> {
  const headers = await authHeaders()
  headers.set('Content-Type', 'application/json')
  if (event.etag) headers.set('If-Match', event.etag)
  const body = googleEventBody(event)
  // PUT retries only on 429 (request not processed). A retried 5xx could hit 412 after a silent success.
  const res = await fetchWithBackoff(
    () =>
      fetch(
        `${CALENDAR_BASE}/calendars/${encodeURIComponent(event.calendarId)}/events/${encodeURIComponent(event.id)}`,
        { method: 'PUT', headers, body: JSON.stringify(body) },
      ),
    { shouldRetry: status => status === 429 },
  )
  if (res.status === 404) {
    const { id: _id, etag: _etag, updated: _updated, htmlLink: _link, source: _source, ...rest } = event
    return createGoogleEvent(event.calendarId, rest)
  }
  if (!res.ok) throw new Error(`Calendar update failed: ${res.status}`)
  const mapped = mapGoogleEvent((await res.json()) as Record<string, unknown>, event.calendarId)
  if (mapped.recurrence?.length && !mapped.recurringEventId) {
    seriesMasterCache.set(seriesCacheKey(event.calendarId, mapped.id), mapped)
  }
  return mapped
}

export async function deleteGoogleEvent(calendarId: string, eventId: string): Promise<void> {
  const headers = await authHeaders()
  const res = await fetchWithBackoff(() =>
    fetch(`${CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers,
    }),
  )
  // 404/410: already gone on Google — treat as success so local delete still sticks.
  if (!res.ok && res.status !== 204 && res.status !== 404 && res.status !== 410) {
    throw new Error(`Calendar delete failed: ${res.status}`)
  }
}

export async function searchGoogleContacts(query: string, pageSize = 10) {
  const q = query.trim()
  if (!q) return []
  const headers = await authHeaders()
  const params = new URLSearchParams({
    query: q,
    pageSize: String(pageSize),
    readMask: 'names,emailAddresses,photos',
  })
  const res = await fetch(`${PEOPLE_BASE}/people:searchContacts?${params}`, { headers })
  if (!res.ok) throw new Error(`Contacts search failed: ${res.status}`)
  const data = (await res.json()) as {
    results?: Array<{
      person?: {
        resourceName?: string
        names?: Array<{ displayName?: string }>
        emailAddresses?: Array<{ value?: string }>
        photos?: Array<{ url?: string }>
      }
    }>
  }
  const contacts = []
  for (const r of data.results ?? []) {
    const person = r.person
    if (!person) continue
    const emails = (person.emailAddresses ?? []).map((e) => e.value).filter((v): v is string => Boolean(v))
    if (!emails.length) continue
    contacts.push({
      resourceName: person.resourceName,
      displayName: person.names?.[0]?.displayName ?? emails[0],
      emails,
      photoUrl: person.photos?.[0]?.url,
    })
  }
  return contacts
}

export type { GoogleOAuthTokens }
