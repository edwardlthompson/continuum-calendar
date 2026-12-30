import type { CalendarEvent } from '@continuum/shared'
import {
  eventRowKey,
  formatEventRowWhen,
  formatSourceLabel,
  selectionState,
  serverCopyWarning,
} from '../services/duplicateSelection'

interface DuplicateEventListProps {
  title: string
  itemLabelSingular: string
  itemLabelPlural: string
  rows: readonly CalendarEvent[]
  selected: ReadonlySet<string>
  confirming: boolean
  onToggle: (key: string) => void
  onSelectAll: () => void
  onClearAll: () => void
  onRequestDelete: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}

const smallBtn =
  'rounded border border-[var(--cc-border)] px-2 py-0.5 text-xs disabled:cursor-not-allowed disabled:opacity-50'

/** Interactive review list with per-row checkboxes, Select all / Unselect all, and confirmed delete. */
export function DuplicateEventList({
  title,
  itemLabelSingular,
  itemLabelPlural,
  rows,
  selected,
  confirming,
  onToggle,
  onSelectAll,
  onClearAll,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: DuplicateEventListProps) {
  if (rows.length === 0) return null
  const { selectedCount, totalCount, allSelected, someSelected } = selectionState(rows, selected)
  const unit = selectedCount === 1 ? itemLabelSingular : itemLabelPlural

  return (
    <div className="flex flex-col gap-1.5 rounded border border-[var(--cc-border)] p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-[var(--cc-text)]">
          {title} ({selectedCount} of {totalCount} selected)
        </span>
        <div className="flex items-center gap-1">
          <button type="button" className={smallBtn} disabled={allSelected} onClick={onSelectAll}>
            Select all
          </button>
          <button type="button" className={smallBtn} disabled={!someSelected} onClick={onClearAll}>
            Unselect all
          </button>
        </div>
      </div>

      <div
        className="flex max-h-52 flex-col divide-y divide-[var(--cc-border)] overflow-y-auto rounded border border-[var(--cc-border)]"
        role="group"
        aria-label={title}
      >
        {rows.map((event) => {
          const key = eventRowKey(event)
          const checked = selected.has(key)
          const when = formatEventRowWhen(event)
          const source = formatSourceLabel(event.source)
          const warning = serverCopyWarning(event.source)
          return (
            <label
              key={key}
              className="flex cursor-pointer items-start gap-2 px-2 py-1 hover:bg-[var(--cc-surface-2,transparent)]"
            >
              <input
                type="checkbox"
                className="mt-0.5 shrink-0"
                checked={checked}
                onChange={() => onToggle(key)}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-[var(--cc-text)]">
                  {event.title?.trim() || '(Untitled)'}
                </span>
                <span className="block truncate text-[11px] text-[var(--cc-muted)]">
                  {when ? `${when} · ${source}` : source}
                </span>
                {warning ? (
                  <span
                    className="mt-0.5 inline-block rounded bg-[var(--cc-surface-2,transparent)] px-1 text-[10px] text-[var(--cc-muted)]"
                    title={warning}
                    data-testid="server-copy-badge"
                  >
                    ⚠ {warning}
                  </span>
                ) : null}
              </span>
            </label>
          )
        })}
      </div>

      {confirming && someSelected ? (
        <div className="flex flex-wrap items-center gap-2 pt-0.5" role="alertdialog" aria-label={`Confirm delete ${title}`}>
          <span className="text-[var(--cc-text)]">
            Delete {selectedCount} selected {unit}?
          </span>
          <button type="button" className="underline" onClick={onCancelDelete}>
            Cancel
          </button>
          <button type="button" className="font-medium underline" onClick={onConfirmDelete}>
            Confirm delete
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="rounded border border-[var(--cc-border)] px-2 py-1 text-left font-medium text-[var(--cc-text)] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!someSelected}
          onClick={onRequestDelete}
        >
          {someSelected
            ? `Delete ${selectedCount} selected ${unit}`
            : `Select ${itemLabelPlural} above to delete`}
        </button>
      )}
    </div>
  )
}
