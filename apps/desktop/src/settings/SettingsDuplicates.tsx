import type { CalendarEvent } from '@continuum/shared'
import { useState } from 'react'
import { loadEvents } from '../data/localStore'
import { continuumLogger } from '../diagnostics/continuumLogger.ts'
import { removeEventsLocally, restoreEventsLocally } from '../services/duplicateCleanup'
import { findImportedBirthdayEvents, planDuplicateCleanup } from '../services/duplicateEvents'
import {
  clearSelection,
  initialSelection,
  selectAllRows,
  selectedRows,
  sortCleanupRows,
  toggleSelection,
} from '../services/duplicateSelection'
import { pushLocalEventsNow } from '../services/localEventsSync'
import { DuplicateEventList } from './DuplicateEventList'
import type { SettingsFormModel } from './settingsTypes'

type Report = {
  groupCount: number
  duplicates: CalendarEvent[]
  googleCopies: number
  birthdays: CalendarEvent[]
}

function scanStore(): Report {
  const events = loadEvents()
  const plan = planDuplicateCleanup(events)
  return {
    groupCount: plan.groupCount,
    duplicates: sortCleanupRows(plan.remove),
    googleCopies: plan.googleCopies,
    birthdays: sortCleanupRows(findImportedBirthdayEvents(events)),
  }
}

const btn = 'rounded border border-[var(--cc-border)] px-2 py-1 text-left'

/** Scan the local store for duplicate events and imported birthdays; user selects rows before deleting. */
export function SettingsDuplicates({ form }: { form: SettingsFormModel }) {
  const [report, setReport] = useState<Report | null>(null)
  const [selectedDuplicates, setSelectedDuplicates] = useState<Set<string>>(initialSelection)
  const [selectedBirthdays, setSelectedBirthdays] = useState<Set<string>>(initialSelection)
  const [confirm, setConfirm] = useState<'duplicates' | 'birthdays' | null>(null)

  const refreshScan = () => {
    setReport(scanStore())
    setSelectedDuplicates(clearSelection())
    setSelectedBirthdays(clearSelection())
    setConfirm(null)
  }

  const runRemoval = (kind: 'duplicates' | 'birthdays') => {
    if (!report) return
    const rows =
      kind === 'duplicates'
        ? selectedRows(report.duplicates, selectedDuplicates)
        : selectedRows(report.birthdays, selectedBirthdays)
    setConfirm(null)
    if (rows.length === 0) return
    try {
      const next = removeEventsLocally(rows)
      form.setEvents(next)
      if (form.signedIn) {
        void pushLocalEventsNow().catch((e) => continuumLogger.error('Local events push failed', e))
      }
      const label = kind === 'duplicates' ? `remove ${rows.length} duplicate copies` : `remove ${rows.length} imported birthdays`
      form.pushUndo?.({
        label,
        undo: () => {
          form.setEvents(restoreEventsLocally(rows))
          if (form.signedIn) void pushLocalEventsNow().catch((e) => continuumLogger.error('Local events push failed', e))
        },
        redo: () => {
          form.setEvents(removeEventsLocally(rows))
          if (form.signedIn) void pushLocalEventsNow().catch((e) => continuumLogger.error('Local events push failed', e))
        },
      })
      form.flash(
        kind === 'duplicates'
          ? `Deleted ${rows.length} duplicate ${rows.length === 1 ? 'copy' : 'copies'}`
          : `Deleted ${rows.length} imported birthday ${rows.length === 1 ? 'event' : 'events'}`,
      )
      refreshScan()
    } catch (e) {
      continuumLogger.error('Duplicate removal failed', e)
      form.flash(e instanceof Error ? e.message : 'Removal failed')
    }
  }

  return (
    <div className="flex flex-col gap-1.5 rounded border border-[var(--cc-border)] p-2">
      <div className="text-sm font-medium">Duplicates &amp; imported birthdays</div>
      <button type="button" className={btn} onClick={refreshScan}>
        Scan for duplicate events
      </button>
      {report ? (
        <div className="flex flex-col gap-2 text-xs text-[var(--cc-muted)]">
          <p>
            {report.groupCount === 0
              ? 'No duplicate events found.'
              : `${report.groupCount} ${report.groupCount === 1 ? 'event has' : 'events have'} extra copies; ${report.duplicates.length} local ${report.duplicates.length === 1 ? 'copy' : 'copies'} found.`}
          </p>
          {report.googleCopies > 0 ? (
            <p>
              {report.googleCopies} extra {report.googleCopies === 1 ? 'copy exists' : 'copies exist'} on Google
              itself. Delete those in Google Calendar; they are not removed here.
            </p>
          ) : null}
          <DuplicateEventList
            title="Duplicate copies"
            itemLabelSingular="duplicate copy"
            itemLabelPlural="duplicate copies"
            rows={report.duplicates}
            selected={selectedDuplicates}
            confirming={confirm === 'duplicates'}
            onToggle={(key) => {
              setConfirm(null)
              setSelectedDuplicates((prev) => toggleSelection(prev, key))
            }}
            onSelectAll={() => {
              setConfirm(null)
              setSelectedDuplicates(selectAllRows(report.duplicates))
            }}
            onClearAll={() => {
              setConfirm(null)
              setSelectedDuplicates(clearSelection())
            }}
            onRequestDelete={() => setConfirm('duplicates')}
            onCancelDelete={() => setConfirm(null)}
            onConfirmDelete={() => runRemoval('duplicates')}
          />
          <DuplicateEventList
            title="Imported birthday events"
            itemLabelSingular="imported birthday"
            itemLabelPlural="imported birthdays"
            rows={report.birthdays}
            selected={selectedBirthdays}
            confirming={confirm === 'birthdays'}
            onToggle={(key) => {
              setConfirm(null)
              setSelectedBirthdays((prev) => toggleSelection(prev, key))
            }}
            onSelectAll={() => {
              setConfirm(null)
              setSelectedBirthdays(selectAllRows(report.birthdays))
            }}
            onClearAll={() => {
              setConfirm(null)
              setSelectedBirthdays(clearSelection())
            }}
            onRequestDelete={() => setConfirm('birthdays')}
            onCancelDelete={() => setConfirm(null)}
            onConfirmDelete={() => runRemoval('birthdays')}
          />
        </div>
      ) : null}
    </div>
  )
}
