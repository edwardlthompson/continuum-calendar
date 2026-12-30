// Pure retry/backoff for idempotent HTTP calls (no imports: runs under node --test).
// Retries 429 and 5xx, honours Retry-After (seconds or HTTP-date), uses capped exponential backoff with jitter.

export interface BackoffOptions {
  /** Retries after the first attempt. Default 3. */
  retries?: number
  baseDelayMs?: number
  maxDelayMs?: number
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  random?: () => number
  /** Which statuses are retried. Default: 429 and 5xx. */
  shouldRetry?: (status: number) => boolean
}

export function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599)
}

/** Parses `Retry-After` as delta-seconds or an HTTP-date. Null when absent or invalid. */
export function parseRetryAfterMs(value: string | null, nowMs: number): number | null {
  if (!value) return null
  const trimmed = value.trim()
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000
  const at = Date.parse(trimmed)
  if (Number.isNaN(at)) return null
  return Math.max(0, at - nowMs)
}

/** Delay before retry `attempt` (0-based). Retry-After wins when present; otherwise capped exponential with jitter. */
export function backoffDelayMs(
  attempt: number,
  retryAfterMs: number | null,
  opts: { baseDelayMs: number; maxDelayMs: number; random: () => number },
): number {
  if (retryAfterMs !== null) return Math.min(retryAfterMs, opts.maxDelayMs)
  const exp = Math.min(opts.maxDelayMs, opts.baseDelayMs * 2 ** attempt)
  // "Equal jitter": keep at least half the exponential delay so retries never stampede.
  return Math.round(exp * (0.5 + opts.random() * 0.5))
}

const defaultSleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/**
 * Sends a request, retrying retryable statuses and network errors. Only use for idempotent
 * methods (GET/PUT/DELETE): a retried POST could create duplicates.
 */
export async function fetchWithBackoff(
  send: () => Promise<Response>,
  opts: BackoffOptions = {},
): Promise<Response> {
  const retries = opts.retries ?? 3
  const cfg = {
    baseDelayMs: opts.baseDelayMs ?? 500,
    maxDelayMs: opts.maxDelayMs ?? 30_000,
    random: opts.random ?? Math.random,
  }
  const sleep = opts.sleep ?? defaultSleep
  const now = opts.now ?? Date.now
  const shouldRetry = opts.shouldRetry ?? isRetryableStatus
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await send()
    } catch (err) {
      if (attempt >= retries) throw err
      await sleep(backoffDelayMs(attempt, null, cfg))
      continue
    }
    if (!shouldRetry(res.status) || attempt >= retries) return res
    const retryAfter = parseRetryAfterMs(res.headers.get('Retry-After'), now())
    await sleep(backoffDelayMs(attempt, retryAfter, cfg))
  }
}
