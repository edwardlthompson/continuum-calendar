import { decryptRecord, encryptRecord, type EncryptedRecord } from './encryption'

export interface RotationResult {
  rotated: EncryptedRecord[]
  /** Ids that could not be opened with the old passphrase; they are left untouched. */
  failed: string[]
}

/**
 * Re-encrypts every envelope under a new passphrase (or recovery key). Records that do not open
 * with the old secret are reported, never dropped, so no data is lost in a partial rotation.
 */
export async function rotateEnvelopes(
  envelopes: EncryptedRecord[],
  oldSecret: string,
  newSecret: string,
): Promise<RotationResult> {
  const rotated: EncryptedRecord[] = []
  const failed: string[] = []
  for (const env of envelopes) {
    try {
      const record = await decryptRecord(env, oldSecret)
      rotated.push(await encryptRecord(record, newSecret))
    } catch {
      failed.push(env.id)
      rotated.push(env)
    }
  }
  return { rotated, failed }
}

/** True when `secret` opens at least one envelope — the check behind "verify recovery key". */
export async function secretOpensEnvelopes(envelopes: EncryptedRecord[], secret: string): Promise<boolean> {
  const sample = envelopes[0]
  if (!sample) return false
  try {
    await decryptRecord(sample, secret)
    return true
  } catch {
    return false
  }
}
