/** Verdict for a typed recovery key. Pure: the validator (core `validateRecoveryKey`) is injected. */
export type RecoveryKeyVerdict =
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'valid'; key: string }

export async function checkRecoveryKeyInput(
  input: string,
  validate: (candidate: string) => Promise<string | null>,
): Promise<RecoveryKeyVerdict> {
  if (input.trim() === '') return { status: 'empty' }
  const key = await validate(input)
  return key ? { status: 'valid', key } : { status: 'invalid' }
}

/** Short fingerprint for display: first and last four characters of the normalised key. */
export function recoveryKeyFingerprint(key: string): string {
  return `${key.slice(0, 4)}…${key.slice(-4)}`
}
