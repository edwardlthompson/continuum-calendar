import { useState } from 'react'
import { summarizeSyncHealth, type SyncSourceInput, type SyncLevel } from '../services/syncHealth'
import {
  buildKeepLocalOp,
  dismissCalDavConflict,
  loadCalDavConflicts,
  type CalDavConflict,
} from '../services/caldavConflicts'
import { findCalDavMember } from '../services/caldavEventWrite'
import { loadCalDavSyncState } from '../services/caldavState'
import { enqueueCalDavOp, loadCalDavWriteQueue, saveCalDavWriteQueue } from '../services/caldavWriteQueue'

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

/** Per-source sync status with last success time, errors, queued items, and CalDAV 412 conflict resolution. */
export function SettingsSyncHealth({ sources }: { sources: SyncSourceInput[] }) {
  // Snapshot the clock once per mount so ages are stable while the panel is open.
  const [nowMs] = useState(() => Date.now())
  const [conflicts, setConflicts] = useState<CalDavConflict[]>(() => loadCalDavConflicts())
  const [conflictNote, setConflictNote] = useState('')
  const { rows, overall } = summarizeSyncHealth(sources, nowMs)

  function keepServer(c: CalDavConflict) {
    setConflicts(dismissCalDavConflict(c.accountId, c.eventId))
    setConflictNote(`Kept server version for "${c.title}".`)
  }

  function keepLocal(c: CalDavConflict) {
    const member = findCalDavMember(loadCalDavSyncState(c.accountId), c.eventId)
    const op = buildKeepLocalOp(c, member?.etag)
    saveCalDavWriteQueue(c.accountId, enqueueCalDavOp(loadCalDavWriteQueue(c.accountId), op))
    setConflicts(dismissCalDavConflict(c.accountId, c.eventId))
    setConflictNote(`Queued local version for "${c.title}". Sync to push.`)
  }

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
      {conflicts.length > 0 ? (
        <div className="mt-2 flex flex-col gap-1.5 border-t border-[var(--cc-border)] pt-2" data-testid="caldav-conflicts">
          <p className="text-xs font-medium text-[var(--cc-text)]">
            CalDAV conflicts ({conflicts.length}) — server changed while editing:
          </p>
          {conflicts.map((c) => (
            <div key={`${c.accountId}:${c.eventId}`} className="rounded border border-[var(--cc-border)] p-2 text-xs">
              <p className="font-medium text-[var(--cc-text)]">{c.title}</p>
              <p className="opacity-75">{c.kind === 'delete' ? 'Local delete conflicted with server edit' : 'Local edit conflicted with newer server copy'}</p>
              <div className="mt-1.5 flex gap-2">
                <button type="button" className="rounded border border-[var(--cc-border)] px-2 py-0.5" onClick={() => keepServer(c)}>
                  Keep server
                </button>
                <button type="button" className="rounded border border-[var(--cc-border)] px-2 py-0.5" onClick={() => keepLocal(c)}>
                  Keep local (retry)
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {conflictNote ? <p role="status" className="text-xs opacity-80">{conflictNote}</p> : null}
    </section>
  )
}
