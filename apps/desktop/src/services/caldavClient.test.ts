import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CalDavPreconditionError,
  deleteCalDavObject,
  discoverCalDavCollections,
  putCalDavObject,
  syncCalDavCollection,
  type FetchLike,
} from './caldavClient.ts'

const AUTH = 'Basic dGVzdDp0ZXN0'

interface Call {
  url: string
  method: string
  headers: Record<string, string>
  body?: string
}

/** Scripted fetch: each call gets the next canned response; every request is recorded. */
function scripted(responses: Array<{ status: number; body?: string; headers?: Record<string, string>; url?: string }>) {
  const calls: Call[] = []
  const fetchImpl: FetchLike = async (url, init) => {
    const headers = (init.headers ?? {}) as Record<string, string>
    calls.push({ url, method: String(init.method), headers, body: init.body as string | undefined })
    const next = responses.shift()
    if (!next) throw new Error(`unexpected request ${init.method} ${url}`)
    // null body: a 204 may not carry a body, and Response rejects '' for it.
    const res = new Response(next.body ?? null, { status: next.status, headers: next.headers })
    Object.defineProperty(res, 'url', { value: next.url ?? url })
    return res
  }
  return { fetchImpl, calls }
}

const principalXml = `<d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop>
<d:current-user-principal><d:href>/principals/edward/</d:href></d:current-user-principal></d:prop></d:propstat></d:response></d:multistatus>`

const homeXml = `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:response><d:href>/principals/edward/</d:href><d:propstat><d:prop>
<c:calendar-home-set><d:href>/cal/edward/</d:href></c:calendar-home-set></d:prop></d:propstat></d:response></d:multistatus>`

const calendarsXml = `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/">
<d:response><d:href>/cal/edward/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop></d:propstat></d:response>
<d:response><d:href>/cal/edward/work/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/><c:calendar/></d:resourcetype>
<d:displayname>Work</d:displayname><cs:getctag>c1</cs:getctag></d:prop></d:propstat></d:response>
</d:multistatus>`

test('discovery walks well-known → principal → home set → calendars', async () => {
  const { fetchImpl, calls } = scripted([
    { status: 207, body: principalXml, url: 'https://dav.example.com/.well-known/caldav' },
    { status: 207, body: homeXml, url: 'https://dav.example.com/principals/edward/' },
    { status: 207, body: calendarsXml, url: 'https://dav.example.com/cal/edward/' },
  ])
  const cals = await discoverCalDavCollections(fetchImpl, AUTH, 'https://dav.example.com/')
  assert.deepEqual(
    calls.map((c) => [c.method, c.url, c.headers.Depth]),
    [
      ['PROPFIND', 'https://dav.example.com/.well-known/caldav', '0'],
      ['PROPFIND', 'https://dav.example.com/principals/edward/', '0'],
      ['PROPFIND', 'https://dav.example.com/cal/edward/', '1'],
    ],
  )
  assert.equal(calls[0]?.headers.Authorization, AUTH)
  assert.deepEqual(cals, [
    { url: 'https://dav.example.com/cal/edward/work/', displayName: 'Work', ctag: 'c1', syncToken: undefined },
  ])
})

test('discovery falls back to the typed URL when the server names no principal', async () => {
  const { fetchImpl, calls } = scripted([
    { status: 207, body: '<d:multistatus xmlns:d="DAV:"/>' },
    { status: 207, body: homeXml },
    { status: 207, body: calendarsXml },
  ])
  await discoverCalDavCollections(fetchImpl, AUTH, 'https://dav.example.com/principals/edward/')
  assert.equal(calls[1]?.url, 'https://dav.example.com/principals/edward/')
})

test('discovery surfaces a bad credential as a PROPFIND error', async () => {
  const { fetchImpl } = scripted([{ status: 401 }])
  await assert.rejects(discoverCalDavCollections(fetchImpl, AUTH, 'https://dav.example.com/'), /PROPFIND failed: 401/)
})

test('sync-collection separates changed members from 404 deletions and returns the new token', async () => {
  const xml = `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">
  <d:response><d:href>/cal/work/a.ics</d:href><d:propstat><d:prop><d:getetag>"e2"</d:getetag>
  <c:calendar-data>BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
END:VEVENT
END:VCALENDAR</c:calendar-data></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>
  <d:response><d:href>/cal/work/b.ics</d:href><d:status>HTTP/1.1 404 Not Found</d:status></d:response>
  <d:sync-token>tok-2</d:sync-token></d:multistatus>`
  const { fetchImpl, calls } = scripted([{ status: 207, body: xml }])
  const out = await syncCalDavCollection(fetchImpl, AUTH, 'https://dav.example.com/cal/work/', 'tok-1')
  assert.equal(calls[0]?.method, 'REPORT')
  assert.match(calls[0]?.body ?? '', /tok-1/)
  assert.deepEqual(out.changed.map((c) => [c.url, c.etag]), [['https://dav.example.com/cal/work/a.ics', '"e2"']])
  assert.match(out.changed[0]?.ics ?? '', /UID:a/)
  assert.deepEqual(out.deleted, ['https://dav.example.com/cal/work/b.ics'])
  assert.equal(out.syncToken, 'tok-2')
})

test('PUT with a known ETag sends If-Match and returns the new ETag', async () => {
  const { fetchImpl, calls } = scripted([{ status: 204, headers: { ETag: '"e3"' } }])
  const out = await putCalDavObject(fetchImpl, AUTH, 'https://h/cal/work/a.ics', 'BEGIN:VCALENDAR', '"e2"')
  assert.equal(calls[0]?.headers['If-Match'], '"e2"')
  assert.equal(calls[0]?.headers['If-None-Match'], undefined)
  assert.equal(out.etag, '"e3"')
})

test('PUT without an ETag is create-only (If-None-Match: *)', async () => {
  const { fetchImpl, calls } = scripted([{ status: 201 }])
  await putCalDavObject(fetchImpl, AUTH, 'https://h/cal/work/new.ics', 'BEGIN:VCALENDAR')
  assert.equal(calls[0]?.headers['If-None-Match'], '*')
  assert.equal(calls[0]?.headers['If-Match'], undefined)
})

test('PUT 412 becomes CalDavPreconditionError so the caller can keep the local edit', async () => {
  const { fetchImpl } = scripted([{ status: 412 }])
  await assert.rejects(
    putCalDavObject(fetchImpl, AUTH, 'https://h/cal/work/a.ics', 'x', '"old"'),
    CalDavPreconditionError,
  )
})

test('DELETE sends If-Match, treats 404 as already gone, and 412 as a conflict', async () => {
  const ok = scripted([{ status: 204 }])
  await deleteCalDavObject(ok.fetchImpl, AUTH, 'https://h/cal/work/a.ics', '"e2"')
  assert.equal(ok.calls[0]?.headers['If-Match'], '"e2"')

  const gone = scripted([{ status: 404 }])
  await deleteCalDavObject(gone.fetchImpl, AUTH, 'https://h/cal/work/a.ics')

  const conflict = scripted([{ status: 412 }])
  await assert.rejects(deleteCalDavObject(conflict.fetchImpl, AUTH, 'https://h/cal/work/a.ics', '"old"'), CalDavPreconditionError)
})
