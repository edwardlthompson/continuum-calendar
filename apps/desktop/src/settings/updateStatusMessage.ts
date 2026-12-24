const UNEXPECTED = 'Update check returned an unexpected response.'

/** Turns the check_for_updates result into a line for the Settings → About status. */
export function updateStatusMessage(result: unknown): string {
  if (typeof result !== 'object' || result === null) return UNEXPECTED
  const r = result as { status?: unknown; version?: unknown }
  if (r.status === 'up-to-date') return "You're on the latest version."
  if (r.status === 'available' && typeof r.version === 'string' && r.version) {
    return `Update ${r.version} is available.`
  }
  return UNEXPECTED
}
