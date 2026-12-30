import { useEffect } from 'react'
import { DESKTOP_HOTKEY_CATALOG } from '../hooks/desktopHotkeys'

/** Modal list of keyboard shortcuts. Closes on Escape, `?`, or a backdrop click. */
export function HotkeyCheatSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === '?') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="w-[min(28rem,92vw)] rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface)] p-4 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-base font-semibold text-[var(--cc-text)]">Keyboard shortcuts</h2>
        <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm">
          {DESKTOP_HOTKEY_CATALOG.map((entry) => (
            <div key={entry.label} className="contents">
              <dt className="text-[var(--cc-text)]">{entry.label}</dt>
              <dd className="font-mono text-[var(--cc-muted)]">{entry.hint}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
