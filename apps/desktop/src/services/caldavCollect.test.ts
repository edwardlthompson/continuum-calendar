import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyCalDavChanges, collectCalDavMembers, type CalDavSyncState } from './caldavCollect.ts'
import type { FetchLike } from './caldavClient.ts'

const AUTH = 'Basic dGVzdDp0ZXN0'
const COL = 'https://dav.example.com/cal/edward/work/'

function syncXml(members: string, token: string): string {
  return `<d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">${members}<d:sync-token>${token}</d:sync-token></d:multistatus>`
}

function member(name: string, ics: string, etag = '"e1"'): string {
  return `<d:response><d:href>/cal/edward/work/${name}.ics</d:href><d:propstat><d:prop>
<d:getetag>${etag}</d:getetag><c:calendar-data>${ics}</c:calendar-data></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`
}

function gone(name: string): string {
  return `<d:response><d:href>/cal/edward/work/${name}.ics</d:href><d:status>HTTP/1.1 404 Not Found</d:status></d:response>`
}

/** Scripted fetch that records each REPORT body and replies in order. */
function scripted(replies: Array<{ status: number; body?: string }>) {
  const bodies: string[] = []
  const fetchImpl: FetchLike = async (_url, init) => {
    bodies.push(String(init.body ?? ''))
    const next = replies.shift()
    if (!next) throw new Error('unexpected request')
    return new Response(next.body ?? null, { status: next.status })
  }
  return { fetchImpl, bodies }
}

test('initial sync stores every member and the sync-token', async () => {
  const { fetchImpl, bodies } = scripted([
    { status: 207, body: syncXml(member('a', 'BEGIN:VEVENT A'), 'tok-1') },
  ])
  const { icsBlocks, state } = await collectCalDavMembers(fetchImpl, AUTH, [COL], {})
  assert.deepEqual(icsBlocks, ['BEGIN:VEVENT A'])
  assert.equal(state[COL].syncToken, 'tok-1')
  assert.equal(state[COL].members[`https://dav.example.com/cal/edward/work/a.ics`].etag, '"e1"')
  assert.match(bodies[0], /<d:sync-token><\/d:sync-token>/, 'first sync sends an empty token')
})

test('incremental sync sends the stored token and merges changes', async () => {
  const prev: CalDavSyncState = {
    [COL]: {
      syncToken: 'tok-1',
      members: {
        'https://dav.example.com/cal/edward/work/a.ics': { etag: '"e1"', ics: 'OLD A' },
        'https://dav.example.com/cal/edward/work/b.ics': { etag: '"e2"', ics: 'B' },
      },
    },
  }
  const { fetchImpl, bodies } = scripted([
    {
      status: 207,
      body: syncXml(member('a', 'NEW A', '"e3"') + gone('b'), 'tok-2'),
    },
  ])
  const { icsBlocks, state } = await collectCalDavMembers(fetchImpl, AUTH, [COL], prev)
  assert.match(bodies[0], /<d:sync-token>tok-1<\/d:sync-token>/)
  assert.deepEqual(icsBlocks, ['NEW A'])
  assert.equal(state[COL].syncToken, 'tok-2')
  assert.equal(state[COL].members['https://dav.example.com/cal/edward/work/a.ics'].etag, '"e3"')
})

test('a rejected stale token falls back to one full sync', async () => {
  const prev: CalDavSyncState = {
    [COL]: { syncToken: 'expired', members: { x: { ics: 'STALE' } } },
  }
  const { fetchImpl, bodies } = scripted([
    { status: 403, body: '' },
    { status: 207, body: syncXml(member('a', 'FRESH A'), 'tok-9') },
  ])
  const { icsBlocks, state } = await collectCalDavMembers(fetchImpl, AUTH, [COL], prev)
  assert.equal(bodies.length, 2)
  assert.match(bodies[1], /<d:sync-token><\/d:sync-token>/, 'retry is a full sync')
  assert.deepEqual(icsBlocks, ['FRESH A'], 'stale cached members are not kept')
  assert.equal(state[COL].syncToken, 'tok-9')
})

test('other errors are not retried and surface to the caller', async () => {
  const prev: CalDavSyncState = { [COL]: { syncToken: 't', members: {} } }
  const { fetchImpl, bodies } = scripted([{ status: 500, body: '' }])
  await assert.rejects(collectCalDavMembers(fetchImpl, AUTH, [COL], prev), /failed: 500/)
  assert.equal(bodies.length, 1)
})

test('collections that disappeared from discovery are dropped from state', async () => {
  const OLD = 'https://dav.example.com/cal/edward/old/'
  const prev: CalDavSyncState = {
    [OLD]: { syncToken: 'o', members: { z: { ics: 'Z' } } },
  }
  const { fetchImpl } = scripted([{ status: 207, body: syncXml('', 'tok-w') }])
  const { icsBlocks, state } = await collectCalDavMembers(fetchImpl, AUTH, [COL], prev)
  assert.equal(OLD in state, false)
  assert.deepEqual(icsBlocks, [])
})

test('applyCalDavChanges keeps the previous token when the response has none', () => {
  const next = applyCalDavChanges({ syncToken: 'keep', members: {} }, { changed: [], deleted: [] })
  assert.equal(next.syncToken, 'keep')
})
