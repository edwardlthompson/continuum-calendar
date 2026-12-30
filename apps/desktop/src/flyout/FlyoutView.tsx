import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { readEventsOverlapping, upsertEvents } from '../data/localStore'
import { agendaRows, quickAddEvent, todayRange, type FlyoutRow } from './flyoutAgenda'
import { daysWithEvents, monthRange, shiftMonth } from './miniMonth'
import { FlyoutMiniMonth } from './FlyoutMiniMonth'

/**
 * Tray flyout content: today's agenda, a mini-month and a quick-add. It runs in its own window and
 * reads the same IndexedDB store as the main window, so it does not load the full app.
 */
export function FlyoutView() {
  const [rows, setRows] = useState<FlyoutRow[]>([])
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [anchor, setAnchor] = useState(() => new Date())
  const [today, setToday] = useState(() => new Date())
  const [eventDays, setEventDays] = useState<Set<string>>(() => new Set())

  const load = useCallback(() => {
    const now = new Date()
    const { minMs, maxMs } = todayRange(now)
    return readEventsOverlapping(minMs, maxMs).then((events) => {
      setToday(now)
      setRows(agendaRows(events))
    })
  }, [])

  const loadMonth = useCallback((month: Date) => {
    const { minMs, maxMs } = monthRange(month)
    return readEventsOverlapping(minMs, maxMs).then((events) => setEventDays(daysWithEvents(events)))
  }, [])

  useEffect(() => {
    void loadMonth(anchor)
  }, [anchor, loadMonth])

  useEffect(() => {
    // The window is reused between opens, so refresh whenever it gains focus.
    const onFocus = () => {
      void load()
      void loadMonth(anchor)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void invoke('flyout_hide')
    }
    void load()
    window.addEventListener('focus', onFocus)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('keydown', onKey)
    }
  }, [load, loadMonth, anchor])

  function onAdd(e: FormEvent) {
    e.preventDefault()
    const event = quickAddEvent(title, new Date(), crypto.randomUUID())
    if (!event) return
    upsertEvents([event])
    setTitle('')
    setNote(`Added "${event.title}" at the next hour`)
    void load()
    void loadMonth(anchor)
  }

  return (
    <div className="flex h-screen flex-col gap-2 bg-[var(--cc-surface)] p-3 text-sm text-[var(--cc-text)]">
      <header className="flex items-center justify-between">
        <strong>Today</strong>
        <button
          type="button"
          className="rounded border border-[var(--cc-border)] px-2 py-0.5 text-xs"
          onClick={() => void invoke('flyout_open_main')}
        >
          Open Continuum
        </button>
      </header>
      <FlyoutMiniMonth
        anchor={anchor}
        today={today}
        eventDays={eventDays}
        onShift={(delta) => setAnchor((a) => shiftMonth(a, delta))}
        onToday={() => {
          setAnchor(new Date())
          setToday(new Date())
        }}
      />
      <ul className="flex flex-1 flex-col gap-1 overflow-y-auto" data-testid="flyout-agenda">
        {rows.length === 0 ? <li className="opacity-70">Nothing scheduled today.</li> : null}
        {rows.map((row) => (
          <li key={row.id} className="flex gap-2">
            <span className="w-20 shrink-0 text-xs opacity-80">{row.when}</span>
            <span className="truncate">{row.title}</span>
          </li>
        ))}
      </ul>
      <form onSubmit={onAdd} className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-[var(--cc-border)] bg-transparent px-2 py-1"
          placeholder="Quick add at the next hour"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Quick add event title"
        />
        <button type="submit" className="rounded border border-[var(--cc-border)] px-2 py-1">
          Add
        </button>
      </form>
      <p role="status" className="min-h-4 text-xs opacity-80">{note}</p>
    </div>
  )
}
