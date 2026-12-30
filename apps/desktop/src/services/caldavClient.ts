/**
 * CalDAV network operations for two-way sync. `fetchImpl` is injected so the protocol flow is
 * unit-tested without a server. Credentials are passed as a ready Authorization header value.
 */
import {
  buildCalendarsPropfindBody,
  buildHomeSetPropfindBody,
  buildPrincipalPropfindBody,
  buildSyncCollectionBody,
  conditionalWriteHeaders,
  parseHrefProperty,
  parseMultiStatus,
  parseSyncToken,
  resolveDavHref,
  wellKnownCalDavUrl,
  type DavResponse,
} from './caldavXml.ts'

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>

/** 412 from a conditional PUT/DELETE: the server copy changed since we last read it. */
export class CalDavPreconditionError extends Error {
  constructor(url: string) {
    super(`CalDAV precondition failed for ${url}; the server copy changed`)
    this.name = 'CalDavPreconditionError'
  }
}

export interface CalDavCollection {
  url: string
  displayName?: string
  ctag?: string
  syncToken?: string
}

export interface CalDavChanges {
  /** Members that were created or modified, with their current ETag and iCalendar body. */
  changed: { url: string; etag?: string; ics: string }[]
  /** Member URLs the server reports as removed (404 inside the sync response). */
  deleted: string[]
  /** Cursor to persist and pass to the next incremental sync. */
  syncToken?: string
}

function davHeaders(authorization: string, depth: string, contentType = 'application/xml; charset=utf-8'): HeadersInit {
  return { Authorization: authorization, Depth: depth, 'Content-Type': contentType }
}

async function propfind(
  fetchImpl: FetchLike,
  authorization: string,
  url: string,
  depth: '0' | '1',
  body: string,
): Promise<{ url: string; xml: string }> {
  const res = await fetchImpl(url, { method: 'PROPFIND', headers: davHeaders(authorization, depth), body })
  if (!res.ok && res.status !== 207) throw new Error(`CalDAV PROPFIND failed: ${res.status}`)
  return { url: res.url || url, xml: await res.text() }
}

/**
 * Autodiscovery: `/.well-known/caldav` → principal → calendar home → calendar collections.
 * Falls back to the URL the user typed when the well-known entry does not name a principal.
 */
export async function discoverCalDavCollections(
  fetchImpl: FetchLike,
  authorization: string,
  serverUrl: string,
): Promise<CalDavCollection[]> {
  const start = await propfind(fetchImpl, authorization, wellKnownCalDavUrl(serverUrl), '0', buildPrincipalPropfindBody())
  const principalHref = parseHrefProperty(start.xml, 'current-user-principal')
  const principalUrl = principalHref ? resolveDavHref(start.url, principalHref) : serverUrl

  const principal = await propfind(fetchImpl, authorization, principalUrl, '0', buildHomeSetPropfindBody())
  const homeHref = parseHrefProperty(principal.xml, 'calendar-home-set')
  const homeUrl = homeHref ? resolveDavHref(principal.url, homeHref) : principalUrl

  const home = await propfind(fetchImpl, authorization, homeUrl, '1', buildCalendarsPropfindBody())
  return parseMultiStatus(home.xml)
    .filter((r: DavResponse) => r.isCalendar)
    .map((r) => ({
      url: resolveDavHref(home.url, r.href),
      displayName: r.displayName,
      ctag: r.ctag,
      syncToken: r.syncToken,
    }))
}

/** Incremental pull via sync-collection. An empty token performs the initial full sync. */
export async function syncCalDavCollection(
  fetchImpl: FetchLike,
  authorization: string,
  collectionUrl: string,
  syncToken?: string,
): Promise<CalDavChanges> {
  const res = await fetchImpl(collectionUrl, {
    method: 'REPORT',
    headers: davHeaders(authorization, '1'),
    body: buildSyncCollectionBody(syncToken),
  })
  if (!res.ok && res.status !== 207) throw new Error(`CalDAV sync-collection failed: ${res.status}`)
  const xml = await res.text()
  const changed: CalDavChanges['changed'] = []
  const deleted: string[] = []
  for (const r of parseMultiStatus(xml)) {
    const url = resolveDavHref(collectionUrl, r.href)
    if (r.status === 404) deleted.push(url)
    else if (r.calendarData) changed.push({ url, etag: r.etag, ics: r.calendarData })
  }
  return { changed, deleted, syncToken: parseSyncToken(xml) }
}

/**
 * Conditional PUT of one event object. Returns the ETag the server assigned so the next write can
 * be guarded. Throws CalDavPreconditionError on 412.
 */
export async function putCalDavObject(
  fetchImpl: FetchLike,
  authorization: string,
  url: string,
  ics: string,
  etag?: string,
): Promise<{ etag?: string }> {
  const res = await fetchImpl(url, {
    method: 'PUT',
    headers: {
      Authorization: authorization,
      'Content-Type': 'text/calendar; charset=utf-8',
      ...conditionalWriteHeaders(etag),
    },
    body: ics,
  })
  if (res.status === 412) throw new CalDavPreconditionError(url)
  if (!res.ok) throw new Error(`CalDAV PUT failed: ${res.status}`)
  return { etag: res.headers.get('ETag') ?? undefined }
}

/** Conditional DELETE. A 404 means the object is already gone, which counts as success. */
export async function deleteCalDavObject(
  fetchImpl: FetchLike,
  authorization: string,
  url: string,
  etag?: string,
): Promise<void> {
  const res = await fetchImpl(url, {
    method: 'DELETE',
    headers: { Authorization: authorization, ...(etag ? { 'If-Match': etag } : {}) },
  })
  if (res.status === 412) throw new CalDavPreconditionError(url)
  if (!res.ok && res.status !== 404) throw new Error(`CalDAV DELETE failed: ${res.status}`)
}
