import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { FetchLike } from './caldavClient.ts'
import { enqueueCalDavOp, flushCalDavWrites, loadCalDavWriteQueue, saveCalDavWriteQueue, type CalDavWriteOp } from './caldavWriteQueue.ts'
import { buildKeepLocalOp, dismissCalDavConflict, loadCalDavConflicts } from './caldavConflicts.ts'
import { eventToCalDavIcs, findCalDavMember, queueCalDavDelete, queueCalDavSave } from './caldavEventWrite.ts'
import { saveCalDavSyncState } from './caldavState.ts'
import { buildIcsEvents } from './icsParse.ts'

function parseIcs(ics: string, calendarId: string, opts: { source: 'caldav'; readOnly: boolean }) {
  return buildIcsEvents(ics, { calendarId, source: opts.source, readOnly: opts.readOnly, isBirthdayLabel: () => false })
}

const memory = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
}

beforeEach(() => memory.clear())

const URL_A = 'https://dav.example/cal/work/a.ics'
const put = (eventId: string, etag?: string, ics = 'BEGIN:VCALENDAR'): CalDavWriteOp => ({
  kind: 'put',
  eventId,
  url: `https://dav.example/cal/work/${eventId}.ics`,
  ics,
  etag,
})

test('enqueue coalesces by UID and keeps the base ETag of the op it replaces', () => {
  let q = enqueueCalDavOp([], put('a', '"v1"', 'one'))
  q = enqueueCalDavOp(q, put('a', undefined, 'two'))
  assert.equal(q.length, 1)
  assert.equal(q[0].ics, 'two')
  assert.equal(q[0].etag, '"v1"')
})

test('a create that was never sent and then deleted leaves nothing to send', () => {
  let q = enqueueCalDavOp([], put('new'))
  q = enqueueCalDavOp(q, { kind: 'delete', eventId: 'new', url: '' })
  assert.deepEqual(q, [])
})

test('a delete of a known server copy is queued with its ETag', () => {
  const q = enqueueCalDavOp([put('a', '"v1"')], { kind: 'delete', eventId: 'a', url: URL_A, etag: '"v1"' })
  assert.equal(q.length, 1)
  assert.equal(q[0].kind, 'delete')
  assert.equal(q[0].etag, '"v1"')
})

function scripted(responses: Array<{ status: number; headers?: Record<string, string> }>) {
  const calls: Array<{ method: string; url: string; headers: Record<string, string> }> = []
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ method: String(init.method), url, headers: (init.headers ?? {}) as Record<string, string> })
    const next = responses.shift()
    if (!next) throw new Error(`unexpected ${init.method} ${url}`)
    return new Response(null, { status: next.status, headers: next.headers })
  }
  return { fetchImpl, calls }
}

test('flush sends puts and deletes in order and clears the queue on success', async () => {
  saveCalDavWriteQueue('acct', [put('a', '"v1"'), { kind: 'delete', eventId: 'b', url: URL_A, etag: '"b1"' }])
  const { fetchImpl, calls } = scripted([{ status: 204, headers: { ETag: '"v2"' } }, { status: 204 }])
  const result = await flushCalDavWrites(fetchImpl, 'Basic x', 'acct')
  assert.equal(result.pushed, 2)
  assert.equal(result.pending, 0)
  assert.deepEqual(result.conflicts, [])
  assert.deepEqual(calls.map((c) => [c.method, c.headers['If-Match']]), [['PUT', '"v1"'], ['DELETE', '"b1"']])
  assert.deepEqual(loadCalDavWriteQueue('acct'), [])
})

test('a 412 drops the local edit as a conflict and keeps sending the rest', async () => {
  saveCalDavWriteQueue('acct', [put('a', '"v1"'), put('c')])
  const { fetchImpl } = scripted([{ status: 412 }, { status: 201 }])
  const result = await flushCalDavWrites(fetchImpl, 'Basic x', 'acct')
  assert.deepEqual(result.conflicts, ['a'])
  assert.equal(result.pushed, 1)
  assert.deepEqual(loadCalDavWriteQueue('acct'), [])
})

test('a server error stops the flush and keeps that op and everything after it', async () => {
  saveCalDavWriteQueue('acct', [put('a'), put('b'), put('c')])
  const { fetchImpl, calls } = scripted([{ status: 201 }, { status: 503 }])
  const result = await flushCalDavWrites(fetchImpl, 'Basic x', 'acct')
  assert.equal(calls.length, 2)
  assert.match(result.error ?? '', /503/)
  assert.deepEqual(loadCalDavWriteQueue('acct').map((o) => o.eventId), ['b', 'c'])
})

const SERVER_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:meet-42@server.example',
  'SUMMARY:Standup',
  'DTSTART:20270105T090000Z',
  'DTEND:20270105T091500Z',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

test('a pulled event keeps its server UID through an edit and round-trips through the parser', () => {
  const [pulled] = parseIcs(SERVER_ICS, 'caldav-acct', { source: 'caldav', readOnly: false })
  assert.equal(pulled.id, 'meet-42@server.example')
  const body = eventToCalDavIcs({ ...pulled, title: 'Standup (moved)' })
  assert.match(body, /^UID:meet-42@server\.example\r?$/m)
  const [again] = parseIcs(body, 'caldav-acct', { source: 'caldav', readOnly: false })
  assert.equal(again.id, pulled.id)
  assert.equal(again.title, 'Standup (moved)')
  assert.equal(again.start, pulled.start)
})

test('findCalDavMember locates an event by UID and returns its URL and ETag', () => {
  const state = {
    'https://dav.example/cal/work/': {
      members: { 'https://dav.example/cal/work/meet.ics': { etag: '"e1"', ics: SERVER_ICS } },
    },
  }
  const found = findCalDavMember(state, 'meet-42@server.example')
  assert.deepEqual(found, { collection: 'https://dav.example/cal/work/', url: 'https://dav.example/cal/work/meet.ics', etag: '"e1"' })
  assert.equal(findCalDavMember(state, 'missing'), undefined)
})

test('queueCalDavSave uses the known member URL and ETag for an existing event', () => {
  saveCalDavSyncState('acct', {
    'https://dav.example/cal/work/': {
      members: { 'https://dav.example/cal/work/meet.ics': { etag: '"e1"', ics: SERVER_ICS } },
    },
  })
  const [ev] = parseIcs(SERVER_ICS, 'caldav-acct', { source: 'caldav', readOnly: false })
  const op = queueCalDavSave('acct', { ...ev, title: 'Edited' })
  assert.equal(op?.url, 'https://dav.example/cal/work/meet.ics')
  assert.equal(op?.etag, '"e1"')
  assert.equal(loadCalDavWriteQueue('acct').length, 1)
})

test('queueCalDavSave creates a new object as <uid>.ics with If-None-Match semantics', () => {
  saveCalDavSyncState('acct', { 'https://dav.example/cal/work/': { members: {} } })
  const op = queueCalDavSave('acct', {
    id: 'fresh-1', calendarId: 'caldav-acct', title: 'New', start: '2027-01-05T09:00:00.000Z', end: '2027-01-05T10:00:00.000Z', source: 'caldav',
  })
  assert.equal(op?.url, 'https://dav.example/cal/work/fresh-1.ics')
  assert.equal(op?.etag, undefined)
})

test('queueCalDavSave is a no-op until the account has been pulled once', () => {
  assert.equal(queueCalDavSave('none', { id: 'x', calendarId: 'c', title: 't', start: '2027-01-05T09:00:00.000Z', end: '2027-01-05T10:00:00.000Z' }), undefined)
})

test('deleting an event that was never on the server drops its unsent create', () => {
  saveCalDavSyncState('acct', { 'https://dav.example/cal/work/': { members: {} } })
  queueCalDavSave('acct', { id: 'tmp', calendarId: 'c', title: 't', start: '2027-01-05T09:00:00.000Z', end: '2027-01-05T10:00:00.000Z' })
  assert.equal(queueCalDavDelete('acct', 'tmp'), false)
  assert.deepEqual(loadCalDavWriteQueue('acct'), [])
})

test('enqueueCalDavOp is pure: the input queue is not mutated', () => {
  const base = [put('a', '"v1"')]
  enqueueCalDavOp(base, put('a', undefined))
  assert.equal(base[0].etag, '"v1"')
})

test('eventToCalDavIcs preserves RRULE and VALARM reminders on recurring series', () => {
  const body = eventToCalDavIcs({
    id: 'series-1@dav.example',
    calendarId: 'caldav-acct',
    title: 'Weekly sync',
    start: '2027-01-05T09:00:00.000Z',
    end: '2027-01-05T09:30:00.000Z',
    recurrence: ['FREQ=WEEKLY;BYDAY=TU'],
    reminders: [{ method: 'popup', minutes: 15 }],
    source: 'caldav',
  })
  assert.match(body, /^RRULE:FREQ=WEEKLY;BYDAY=TU\r?$/m)
  assert.match(body, /^BEGIN:VALARM\r?$/m)
  assert.match(body, /^TRIGGER:-PT15M\r?$/m)
  const [parsed] = parseIcs(body, 'caldav-acct', { source: 'caldav', readOnly: false })
  assert.deepEqual(parsed.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=TU'])
  assert.deepEqual(parsed.reminders, [{ method: 'popup', minutes: 15 }])
})

test('a 412 conflict is recorded and can be resolved via Keep server or Keep local retry op', async () => {
  const ics = eventToCalDavIcs({
    id: 'conf-1',
    calendarId: 'caldav-acct',
    title: 'Local edit title',
    start: '2027-01-05T09:00:00.000Z',
    end: '2027-01-05T10:00:00.000Z',
    source: 'caldav',
  })
  saveCalDavWriteQueue('acct', [put('conf-1', '"v1"', ics)])
  const { fetchImpl } = scripted([{ status: 412 }])
  await flushCalDavWrites(fetchImpl, 'Basic x', 'acct')
  const stored = loadCalDavConflicts()
  assert.equal(stored.length, 1)
  assert.equal(stored[0].title, 'Local edit title')
  const retryOp = buildKeepLocalOp(stored[0], '"v2"')
  assert.equal(retryOp.etag, '"v2"')
  assert.equal(retryOp.ics, ics)
  assert.equal(dismissCalDavConflict('acct', 'conf-1').length, 0)
})
