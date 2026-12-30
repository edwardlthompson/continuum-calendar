// Recovery keys: 20 random bytes + 2-byte SHA-256 checksum, base32 (Crockford alphabet), grouped by 4.
// The normalised string is accepted anywhere a passphrase is, so it can unlock existing envelopes.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const ENTROPY_BYTES = 20
const CHECKSUM_BYTES = 2

function base32Encode(bytes: Uint8Array): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const b of bytes) {
    value = (value << 8) | b
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(text: string): Uint8Array | null {
  const out: number[] = []
  let bits = 0
  let value = 0
  for (const ch of text) {
    const idx = ALPHABET.indexOf(ch)
    if (idx < 0) return null
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Uint8Array.from(out)
}

/** Crockford normalisation: case-insensitive, I/L → 1, O → 0, separators ignored. */
export function normalizeRecoveryKey(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0')
}

async function checksum(entropy: Uint8Array): Promise<Uint8Array> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', entropy as unknown as ArrayBuffer))
  return digest.slice(0, CHECKSUM_BYTES)
}

function group(text: string): string {
  return text.match(/.{1,4}/g)?.join('-') ?? text
}

/** Creates a new recovery key, formatted `XXXX-XXXX-…` for printing or storing. */
export async function generateRecoveryKey(): Promise<string> {
  const entropy = crypto.getRandomValues(new Uint8Array(ENTROPY_BYTES))
  const payload = new Uint8Array(ENTROPY_BYTES + CHECKSUM_BYTES)
  payload.set(entropy)
  payload.set(await checksum(entropy), ENTROPY_BYTES)
  return group(base32Encode(payload))
}

/** Returns the normalised key when the checksum matches, otherwise null (typo detection). */
export async function validateRecoveryKey(input: string): Promise<string | null> {
  const normalized = normalizeRecoveryKey(input)
  if (!/^[0-9A-Z]+$/.test(normalized)) return null
  const bytes = base32Decode(normalized)
  if (!bytes || bytes.length !== ENTROPY_BYTES + CHECKSUM_BYTES) return null
  const entropy = bytes.slice(0, ENTROPY_BYTES)
  const sum = bytes.slice(ENTROPY_BYTES)
  const expected = await checksum(entropy)
  return sum.every((b, i) => b === expected[i]) ? normalized : null
}

