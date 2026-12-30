/**
 * Pure CalDAV/WebDAV XML builders and parsers for the two-way sync protocol (no fetch, no imports).
 * Covers RFC 4918 multistatus, RFC 6578 sync-collection, and RFC 4791 calendar discovery.
 */
import { decodeXmlText } from './caldavParse.ts'

export interface DavResponse {
  href: string
  /** HTTP status from the response's own `<status>`, if present (e.g. 404 for deleted members). */
  status?: number
  etag?: string
  displayName?: string
  ctag?: string
  syncToken?: string
  isCalendar: boolean
  calendarData?: string
}

const NS = '(?:[\\w-]+:)?'

function tagBody(xml: string, name: string): string | undefined {
  const re = new RegExp(`<${NS}${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${NS}${name}>`, 'i')
  return xml.match(re)?.[1]
}

function text(xml: string, name: string): string | undefined {
  const body = tagBody(xml, name)
  if (body === undefined) return undefined
  const value = decodeXmlText(body.replace(/<[^>]+>/g, ''))
  return value || undefined
}

function parseStatusLine(xml: string): number | undefined {
  const line = text(xml, 'status')
  const code = line?.match(/\s(\d{3})/)?.[1]
  return code ? Number(code) : undefined
}

/** Splits a 207 Multi-Status body into its `<response>` entries. */
export function parseMultiStatus(xml: string): DavResponse[] {
  const out: DavResponse[] = []
  const re = new RegExp(`<${NS}response(?:\\s[^>]*)?>([\\s\\S]*?)</${NS}response>`, 'gi')
  let match: RegExpExecArray | null
  while ((match = re.exec(xml))) {
    const body = match[1] ?? ''
    const href = text(body, 'href')
    if (!href) continue
    const resourceType = tagBody(body, 'resourcetype') ?? ''
    out.push({
      href,
      status: parseStatusLine(body),
      etag: text(body, 'getetag'),
      displayName: text(body, 'displayname'),
      ctag: text(body, 'getctag'),
      syncToken: text(body, 'sync-token'),
      isCalendar: /<(?:[\w-]+:)?calendar\s*\/?>/i.test(resourceType),
      calendarData: tagBody(body, 'calendar-data') !== undefined
        ? decodeXmlText(tagBody(body, 'calendar-data') ?? '')
        : undefined,
    })
  }
  return out
}

/** Top-level `<sync-token>` of a sync-collection REPORT: the cursor for the next incremental sync. */
export function parseSyncToken(xml: string): string | undefined {
  return text(xml, 'sync-token')
}

/** `<current-user-principal><href>…</href>` or `<calendar-home-set><href>…</href>`. */
export function parseHrefProperty(xml: string, property: 'current-user-principal' | 'calendar-home-set'): string | undefined {
  const inner = tagBody(xml, property)
  return inner === undefined ? undefined : text(inner, 'href')
}

/** Resolves a server-relative or absolute href against the URL it was returned from. */
export function resolveDavHref(base: string, href: string): string {
  return new URL(href, base).toString()
}

/** Ensures a collection URL ends with `/` so member URLs resolve beneath it. */
export function withTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`
}

/** RFC 6764 well-known entry point for CalDAV autodiscovery, on the server's origin. */
export function wellKnownCalDavUrl(serverUrl: string): string {
  return new URL('/.well-known/caldav', serverUrl).toString()
}

export function buildPrincipalPropfindBody(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>`
}

export function buildHomeSetPropfindBody(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><c:calendar-home-set/></d:prop></d:propfind>`
}

/** Depth 1 PROPFIND on a calendar home: lists collections with the properties sync needs. */
export function buildCalendarsPropfindBody(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<d:propfind xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/"><d:prop>
  <d:resourcetype/><d:displayname/><cs:getctag/><d:sync-token/>
</d:prop></d:propfind>`
}

/** RFC 6578 sync-collection REPORT. An empty token asks for a full initial sync. */
export function buildSyncCollectionBody(syncToken = ''): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<d:sync-collection xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:sync-token>${escapeXml(syncToken)}</d:sync-token>
  <d:sync-level>1</d:sync-level>
  <d:prop><d:getetag/><c:calendar-data/></d:prop>
</d:sync-collection>`
}

/** Member URL for an event object: `<collection>/<uid>.ics`. */
export function eventResourceUrl(collectionUrl: string, uid: string): string {
  return `${withTrailingSlash(collectionUrl)}${encodeURIComponent(uid)}.ics`
}

/**
 * Conditional-write headers. A known ETag means "only overwrite the version I read"; no ETag means
 * "create only if absent", so a stale local copy can never clobber a server-side change.
 */
export function conditionalWriteHeaders(etag?: string): Record<string, string> {
  return etag ? { 'If-Match': etag } : { 'If-None-Match': '*' }
}

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
