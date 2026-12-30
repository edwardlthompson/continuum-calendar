import type { SavedFilter } from '@continuum/shared'

/** Saved search views: "Save view" for the current query, then one chip per view (click to apply, × to remove). */
export function SavedFilterChips(props: {
  query: string
  savedFilters: SavedFilter[]
  onSave: (query: string) => void
  onApply: (query: string) => void
  onRemove: (id: string) => void
}) {
  const { query, savedFilters, onSave, onApply, onRemove } = props
  const trimmed = query.trim()
  const alreadySaved = savedFilters.some(f => f.id === trimmed.toLowerCase())
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1" aria-label="Saved search views">
      {trimmed && !alreadySaved ? (
        <button
          type="button"
          className="cc-btn rounded border border-[var(--cc-border)] px-2 py-0.5 text-xs hover:bg-[var(--cc-accent-soft)]"
          title="Save this search as a view"
          onClick={() => onSave(trimmed)}
        >
          Save view
        </button>
      ) : null}
      {savedFilters.map(f => (
        <span
          key={f.id}
          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs ${
            f.id === trimmed.toLowerCase() ? 'border-[var(--cc-accent)] bg-[var(--cc-accent-soft)]' : 'border-[var(--cc-border)]'
          }`}
        >
          <button type="button" className="max-w-[10rem] truncate" title={`Show events matching “${f.query}”`} onClick={() => onApply(f.query)}>
            {f.query}
          </button>
          <button
            type="button"
            className="px-0.5 text-[var(--cc-muted)] hover:text-[var(--cc-text)]"
            aria-label={`Remove saved view ${f.query}`}
            onClick={() => onRemove(f.id)}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  )
}
