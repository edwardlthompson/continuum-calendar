// Sync health classification for the Settings panel (pure; no imports, runs under node --test).

export interface SyncSourceInput {
  id: string
  label: string
  enabled: boolean
  /** ISO time of the last successful sync, or null/undefined when none is recorded. */
  lastSyncedAt?: string | null
  lastError?: string | null
  /** Items waiting to be pushed or deleted remotely (e.g. peer tombstones). */
  pending?: number
}

export type SyncLevel = 'ok' | 'stale' | 'error' | 'off' | 'unknown'

export interface SyncSourceHealth {
  id: string
  label: string
  level: SyncLevel
  detail: string
}

export const STALE_AFTER_MS = 24 * 60 * 60 * 1000

export function formatAge(ms: number): string {
  const m = Math.round(ms / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h ago`
  return `${Math.round(h / 24)} days ago`
}

export function classifySyncSource(src: SyncSourceInput, nowMs: number): SyncSourceHealth {
  if (!src.enabled) return { id: src.id, label: src.label, level: 'off', detail: 'Turned off' }
  if (src.lastError) return { id: src.id, label: src.label, level: 'error', detail: src.lastError }
  const pending = src.pending ?? 0
  const pendingNote = pending > 0 ? ` · ${pending} waiting to push` : ''
  if (!src.lastSyncedAt) {
    return { id: src.id, label: src.label, level: 'unknown', detail: `No sync recorded yet${pendingNote}` }
  }
  const at = Date.parse(src.lastSyncedAt)
  if (Number.isNaN(at)) {
    return { id: src.id, label: src.label, level: 'unknown', detail: `No sync recorded yet${pendingNote}` }
  }
  const age = nowMs - at
  const level: SyncLevel = age > STALE_AFTER_MS ? 'stale' : 'ok'
  return { id: src.id, label: src.label, level, detail: `Last sync ${formatAge(age)}${pendingNote}` }
}

export function summarizeSyncHealth(sources: SyncSourceInput[], nowMs: number): {
  rows: SyncSourceHealth[]
  overall: SyncLevel
} {
  const rows = sources.map(s => classifySyncSource(s, nowMs))
  const active = rows.filter(r => r.level !== 'off')
  const overall: SyncLevel = active.some(r => r.level === 'error')
    ? 'error'
    : active.some(r => r.level === 'stale')
      ? 'stale'
      : active.length > 0 && active.every(r => r.level === 'ok')
        ? 'ok'
        : 'unknown'
  return { rows, overall }
}
