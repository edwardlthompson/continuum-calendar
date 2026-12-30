// App lock: PIN stored as a PBKDF2 hash (never the PIN), failed-attempt backoff, and an idle-timeout rule.
// Pure apart from WebCrypto; no imports, so it runs under node --test.

export const PIN_MIN_LENGTH = 4
export const PIN_MAX_LENGTH = 8
const ITERATIONS = 310_000
const LOCK_STORAGE_KEY = 'continuum.appLock'

export interface PinRecord {
  v: 1
  salt: string
  hash: string
  iterations: number
  idleMinutes: number
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin)
}

function toB64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromB64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), c => c.charCodeAt(0))
}

async function derive(pin: string, salt: Uint8Array, iterations: number): Promise<string> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as ArrayBuffer, iterations, hash: 'SHA-256' },
    base,
    256,
  )
  return toB64(new Uint8Array(bits))
}

/** Creates a PIN record. Throws when the PIN does not meet the length and digit rules. */
export async function createPinRecord(pin: string, idleMinutes = 5): Promise<PinRecord> {
  if (!isValidPin(pin)) throw new Error(`PIN must be ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digits`)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return {
    v: 1,
    salt: toB64(salt),
    hash: await derive(pin, salt, ITERATIONS),
    iterations: ITERATIONS,
    idleMinutes,
  }
}

export async function verifyPin(pin: string, record: PinRecord): Promise<boolean> {
  if (!isValidPin(pin)) return false
  const candidate = await derive(pin, fromB64(record.salt), record.iterations)
  // Constant-length comparison over the base64 digest.
  let diff = candidate.length ^ record.hash.length
  for (let i = 0; i < candidate.length; i++) diff |= candidate.charCodeAt(i) ^ (record.hash.charCodeAt(i) || 0)
  return diff === 0
}

/** Wait before the next attempt is allowed, after `failures` consecutive wrong PINs (0 when none). */
export function lockoutMs(failures: number): number {
  if (failures < 5) return 0
  return Math.min(60_000 * 2 ** (failures - 5), 15 * 60_000)
}

/** True once no activity has been seen for the configured idle period. Zero/negative disables idle lock. */
export function idleLockDue(lastActivityMs: number, nowMs: number, idleMinutes: number): boolean {
  if (idleMinutes <= 0) return false
  return nowMs - lastActivityMs >= idleMinutes * 60_000
}

export function loadPinRecord(storage: Pick<Storage, 'getItem'> = localStorage): PinRecord | null {
  const raw = storage.getItem(LOCK_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as PinRecord
    return parsed?.v === 1 && parsed.salt && parsed.hash ? parsed : null
  } catch {
    return null
  }
}

export function savePinRecord(record: PinRecord | null, storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage): void {
  if (record) storage.setItem(LOCK_STORAGE_KEY, JSON.stringify(record))
  else storage.removeItem(LOCK_STORAGE_KEY)
}
