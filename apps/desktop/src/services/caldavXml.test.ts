import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildSyncCollectionBody,
  conditionalWriteHeaders,
  escapeXml,
  eventResourceUrl,
  parseHrefProperty,
  parseMultiStatus,
  parseSyncToken,
  resolveDavHref,
  wellKnownCalDavUrl,
} from './caldavXml.ts'

const CALENDARS_XML = `<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:response>
    <d:href>/dav/home/</d:href>
    <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop>
      <d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/dav/home/work/</d:href>
    <d:propstat><d:prop>
      <d:resourcetype><d:collection/><c:calendar/></d:resourcetype>
      <d:displayname>Work</d:displayname>
      <cs:getctag>ctag-42</cs:getctag>
      <d:sync-token>http://sync/token-7</d:sync-token>
    </d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
</d:multistatus>`

test('parseMultiStatus separates calendars from plain collections and reads ctag and sync-token', () => {
  const rs = parseMultiStatus(CALENDARS_XML)
  assert.equal(rs.length, 2)
  assert.equal(rs[0]?.isCalendar, false)
  const work = rs[1]
  assert.equal(work?.isCalendar, true)
  assert.equal(work?.href, '/dav/home/work/')
  assert.equal(work?.displayName, 'Work')
  assert.equal(work?.ctag, 'ctag-42')
  assert.equal(work?.syncToken, 'http://sync/token-7')
})

test('parseMultiStatus reads etag, calendar-data and per-response 404 status', () => {
  const xml = `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:response><d:href>/cal/a.ics</d:href>
    <d:propstat><d:prop><d:getetag>"v2"</d:getetag>
      <c:calendar-data><![CDATA[BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
END:VEVENT
END:VCALENDAR]]></c:calendar-data></d:prop>
      <d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>
  <d:response><d:href>/cal/gone.ics</d:href><d:status>HTTP/1.1 404 Not Found</d:status></d:response>
</d:multistatus>`
  const [a, gone] = parseMultiStatus(xml)
  assert.equal(a?.etag, '"v2"')
  assert.match(a?.calendarData ?? '', /UID:a/)
  assert.equal(gone?.status, 404)
  assert.equal(gone?.calendarData, undefined)
})

test('parseSyncToken reads the top-level token of a sync-collection response', () => {
  const xml = `<d:multistatus xmlns:d="DAV:"><d:sync-token>tok-9</d:sync-token></d:multistatus>`
  assert.equal(parseSyncToken(xml), 'tok-9')
  assert.equal(parseSyncToken('<d:multistatus xmlns:d="DAV:"/>'), undefined)
})

test('parseHrefProperty reads principal and home-set hrefs', () => {
  const xml = `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:response><d:href>/</d:href>
  <d:propstat><d:prop><d:current-user-principal><d:href>/principals/edward/</d:href></d:current-user-principal>
  <c:calendar-home-set><d:href>/cal/edward/</d:href></c:calendar-home-set></d:prop></d:propstat></d:response></d:multistatus>`
  assert.equal(parseHrefProperty(xml, 'current-user-principal'), '/principals/edward/')
  assert.equal(parseHrefProperty(xml, 'calendar-home-set'), '/cal/edward/')
  assert.equal(parseHrefProperty('<d:multistatus/>', 'calendar-home-set'), undefined)
})

test('resolveDavHref handles absolute-path and absolute hrefs', () => {
  assert.equal(resolveDavHref('https://dav.example.com/x/', '/cal/a/'), 'https://dav.example.com/cal/a/')
  assert.equal(resolveDavHref('https://dav.example.com/x/', 'https://other.example/y/'), 'https://other.example/y/')
})

test('wellKnownCalDavUrl keeps the origin and replaces any path', () => {
  assert.equal(wellKnownCalDavUrl('https://dav.example.com/some/deep/path'), 'https://dav.example.com/.well-known/caldav')
})

test('sync-collection body carries the token, or an empty one for the initial sync', () => {
  assert.match(buildSyncCollectionBody('tok-1'), /<d:sync-token>tok-1<\/d:sync-token>/)
  assert.match(buildSyncCollectionBody(), /<d:sync-token><\/d:sync-token>/)
  assert.match(buildSyncCollectionBody('a&b<c'), /a&amp;b&lt;c/)
})

test('eventResourceUrl places the object under the collection and encodes the UID', () => {
  assert.equal(eventResourceUrl('https://h/cal/work', 'abc@x'), 'https://h/cal/work/abc%40x.ics')
  assert.equal(eventResourceUrl('https://h/cal/work/', 'a'), 'https://h/cal/work/a.ics')
})

test('conditionalWriteHeaders guards updates with If-Match and creates with If-None-Match', () => {
  assert.deepEqual(conditionalWriteHeaders('"v3"'), { 'If-Match': '"v3"' })
  assert.deepEqual(conditionalWriteHeaders(), { 'If-None-Match': '*' })
})

test('escapeXml escapes markup characters', () => {
  assert.equal(escapeXml(`<a & "b">`), '&lt;a &amp; &quot;b&quot;&gt;')
})
