import { useState } from 'react'
import { summarizeSyncHealth, type SyncSourceInput, type SyncLevel } from '../services/syncHealth'

const LEVEL_LABEL: Record<SyncLevel, string> = {
  ok: 'OK',
  stale: 'Stale',
  error: 'Error',
  off: 'Off',
  unknown: 'Unknown',
}

const LEVEL_CLASS: Record<SyncLevel, string> = {
  ok: 'text-[var(--cc-text)]',
  stale: 'text-[var(--cc-muted)] underline',
  error: 'text-[var(--cc-text)] font-medium underline',
  off: 'text-[var(--cc-muted)]',
  unknown: 'text-[var(--cc-muted)]',
}

/** Per-source sync status with last success time, errors, and queued items. */
export function SettingsSyncHealth({ sources }: { sources: SyncSourceInput[] }) {
  // Snapshot the clock once per mount so ages are stable while the panel is open.
  const [nowMs] = useState(() => Date.now())
  const { rows, overall } = summarizeSyncHealth(sources, nowMs)
  return (
    <section aria-label="Sync health" className="flex flex-col gap-1.5 text-sm">
      <h3 className="font-medium text-[var(--cc-text)]">
        Sync health <span className="text-xs text-[var(--cc-muted)]">({LEVEL_LABEL[overall]})</span>
      </h3>
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[var(--cc-text)]">{row.label}</span>
            <span className={`text-xs ${LEVEL_CLASS[row.level]}`} title={row.detail}>
              {LEVEL_LABEL[row.level]} · {row.detail}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
