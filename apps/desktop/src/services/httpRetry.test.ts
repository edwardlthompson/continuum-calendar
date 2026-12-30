import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { backoffDelayMs, fetchWithBackoff, isRetryableStatus, parseRetryAfterMs } from './httpRetry.ts'
import { LruMap } from './lruMap.ts'

const noJitter = () => 1 // jitter factor 1 → full exponential delay

describe('httpRetry', () => {
  it('classifies 429 and 5xx as retryable only', () => {
    assert.equal(isRetryableStatus(429), true)
    assert.equal(isRetryableStatus(503), true)
    assert.equal(isRetryableStatus(404), false)
    assert.equal(isRetryableStatus(410), false)
    assert.equal(isRetryableStatus(200), false)
  })

  it('parses Retry-After as seconds and as HTTP-date', () => {
    assert.equal(parseRetryAfterMs('7', 0), 7000)
    const now = Date.UTC(2026, 0, 1, 12, 0, 0)
    assert.equal(parseRetryAfterMs(new Date(now + 4000).toUTCString(), now), 4000)
    assert.equal(parseRetryAfterMs('not a date', 0), null)
    assert.equal(parseRetryAfterMs(null, 0), null)
  })

  it('backoff doubles per attempt, is capped, and Retry-After overrides it', () => {
    const cfg = { baseDelayMs: 500, maxDelayMs: 4000, random: noJitter }
    assert.equal(backoffDelayMs(0, null, cfg), 500)
    assert.equal(backoffDelayMs(2, null, cfg), 2000)
    assert.equal(backoffDelayMs(9, null, cfg), 4000)
    assert.equal(backoffDelayMs(0, 60_000, cfg), 4000)
    assert.equal(backoffDelayMs(0, 1000, cfg), 1000)
  })

  it('retries a 429 with Retry-After then returns the success', async () => {
    const statuses = [429, 200]
    const sleeps: number[] = []
    const res = await fetchWithBackoff(
      async () => new Response(null, { status: statuses.shift()!, headers: { 'Retry-After': '2' } }),
      { sleep: async ms => void sleeps.push(ms), random: noJitter },
    )
    assert.equal(res.status, 200)
    assert.deepEqual(sleeps, [2000])
  })

  it('honours a custom shouldRetry (e.g. PUT retries only on 429)', async () => {
    let calls = 0
    const res = await fetchWithBackoff(async () => {
      calls += 1
      return new Response(null, { status: 503 })
    }, { sleep: async () => {}, shouldRetry: s => s === 429 })
    assert.equal(res.status, 503)
    assert.equal(calls, 1)
  })

  it('does not retry client errors such as 404', async () => {
    let calls = 0
    const res = await fetchWithBackoff(async () => {
      calls += 1
      return new Response(null, { status: 404 })
    }, { sleep: async () => {} })
    assert.equal(res.status, 404)
    assert.equal(calls, 1)
  })

  it('gives up after the retry budget and returns the last retryable response', async () => {
    let calls = 0
    const res = await fetchWithBackoff(async () => {
      calls += 1
      return new Response(null, { status: 503 })
    }, { retries: 2, sleep: async () => {}, random: noJitter })
    assert.equal(res.status, 503)
    assert.equal(calls, 3)
  })

  it('retries network errors and rethrows once the budget is spent', async () => {
    let calls = 0
    await assert.rejects(
      fetchWithBackoff(async () => {
        calls += 1
        throw new TypeError('network down')
      }, { retries: 2, sleep: async () => {}, random: noJitter }),
      /network down/,
    )
    assert.equal(calls, 3)
  })
})

describe('LruMap', () => {
  it('evicts the least recently used entry beyond capacity', () => {
    const m = new LruMap<string, number>(2)
    m.set('a', 1).set('b', 2)
    assert.equal(m.get('a'), 1) // a is now most recent
    m.set('c', 3) // evicts b
    assert.equal(m.has('b'), false)
    assert.equal(m.get('a'), 1)
    assert.equal(m.get('c'), 3)
    assert.equal(m.size, 2)
  })

  it('rejects a non-positive capacity', () => {
    assert.throws(() => new LruMap<string, number>(0), RangeError)
  })
})
