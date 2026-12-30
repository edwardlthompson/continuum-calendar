// Pure rule for the passphrase change form. Runs under node --test.

/** New passphrase must be at least 12 characters and typed the same way twice. */
export function passphraseCanChange(next: string, confirm: string): boolean {
  return next.length >= 12 && next === confirm
}
