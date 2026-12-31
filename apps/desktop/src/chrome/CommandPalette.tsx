import { useRef, useState } from 'react'
import { PALETTE_COMMANDS, filterPaletteCommands, type PaletteCommand, type PaletteCommandId } from './paletteCommands'
import { readPalettePins, sortPinnedFirst, togglePalettePin, writePalettePins } from './palettePins'
import { useDismiss } from './useDismiss'

export function CommandPalette(props: {
  onClose: () => void
  onRun: (id: PaletteCommandId) => void
  /** Extra commands (e.g. saved stamps) appended to the built-in list. */
  commands?: PaletteCommand[]
  /** Called with the typed text when no command matches; the caller parses it into an event draft. */
  onQuickAdd?: (text: string) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [pins, setPins] = useState<string[]>(readPalettePins)
  const hits = sortPinnedFirst(filterPaletteCommands(query, [...PALETTE_COMMANDS, ...(props.commands ?? [])]), pins)
  useDismiss(true, props.onClose, root)

  const togglePin = (id: string) => {
    const next = togglePalettePin(pins, id)
    setPins(next)
    writePalettePins(next)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[15vh]" role="presentation">
      <div
        ref={root}
        role="dialog"
        aria-label="Command palette"
        className="w-full max-w-md rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-lg"
      >
        <input
          autoFocus
          className="cc-native-field mb-2 w-full rounded border border-[var(--cc-border)] px-2 py-1.5"
          aria-label="Filter commands"
          placeholder="Search commands"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            if (hits[0]) {
              e.preventDefault()
              props.onRun(hits[0].id)
            } else if (query.trim() && props.onQuickAdd) {
              e.preventDefault()
              props.onQuickAdd(query.trim())
            }
          }}
        />
        {hits.length === 0 ? (
          <div className="px-2 py-1.5 text-sm">
            <p className="text-[var(--cc-muted)]">No matching commands</p>
            {query.trim() && props.onQuickAdd ? (
              <button
                type="button"
                className="mt-1 block w-full rounded px-2 py-1.5 text-left hover:bg-[var(--cc-accent-soft)]"
                onClick={() => props.onQuickAdd?.(query.trim())}
              >
                Create event “{query.trim()}”
              </button>
            ) : null}
          </div>
        ) : (
          <ul role="listbox" aria-label="Commands" className="max-h-64 overflow-auto">
            {hits.map((c) => {
              const pinned = pins.includes(c.id)
              return (
                <li key={c.id} role="option" className="flex items-center gap-1">
                  <button
                    type="button"
                    className="block flex-1 rounded px-2 py-1.5 text-left text-sm hover:bg-[var(--cc-accent-soft)]"
                    onClick={() => props.onRun(c.id)}
                  >
                    {c.label}
                  </button>
                  <button
                    type="button"
                    aria-label={`${pinned ? 'Unpin' : 'Pin'} ${c.label}`}
                    aria-pressed={pinned}
                    title={pinned ? 'Unpin command' : 'Pin command to top'}
                    className="rounded px-1.5 py-1 text-xs opacity-70 hover:bg-[var(--cc-accent-soft)]"
                    onClick={() => togglePin(c.id)}
                  >
                    {pinned ? '★' : '☆'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
