import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { readEventsOverlapping, upsertEvents } from '../data/localStore'
import { agendaRows, dayKeyFromDate, dayRange, quickAddEventForDay, type FlyoutRow } from './flyoutAgenda'
import { daysWithEvents, monthRange, shiftMonth } from './miniMonth'
import { FlyoutMiniMonth } from './FlyoutMiniMonth'

/**
 * Tray flyout content: selectable day agenda, mini-month and quick-add. Runs in its own window
 * and reads the same IndexedDB store as the main window, so it does not load the full app.
 */
export function FlyoutView() {
  const [rows, setRows] = useState<FlyoutRow[]>([])
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [anchor, setAnchor] = useState(() => new Date())
  const [today, setToday] = useState(() => new Date())
  const [selectedDayKey, setSelectedDayKey] = useState(() => dayKeyFromDate(new Date()))
  const [eventDays, setEventDays] = useState<Set<string>>(() => new Set())

  const todayKey = dayKeyFromDate(today)
  const isTodaySelected = selectedDayKey === todayKey

  const load = useCallback((targetKey: string) => {
    const now = new Date()
    const { minMs, maxMs } = dayRange(targetKey, now)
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
    void load(selectedDayKey)
  }, [selectedDayKey, load])

  useEffect(() => {
    // The window is reused between opens, so refresh whenever it gains focus.
    const onFocus = () => {
      void load(selectedDayKey)
      void loadMonth(anchor)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void invoke('flyout_hide')
    }
    window.addEventListener('focus', onFocus)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('keydown', onKey)
    }
  }, [load, loadMonth, anchor, selectedDayKey])

  function onAdd(e: FormEvent) {
    e.preventDefault()
    const now = new Date()
    const event = quickAddEventForDay(title, selectedDayKey, now, crypto.randomUUID())
    if (!event) return
    upsertEvents([event])
    setTitle('')
    setNote(
      selectedDayKey === dayKeyFromDate(now)
        ? `Added "${event.title}" at the next hour`
        : `Added "${event.title}" on ${selectedDayKey} at 9:00`,
    )
    void load(selectedDayKey)
    void loadMonth(anchor)
  }

  function handleSelectDay(dayKey: string) {
    setSelectedDayKey(dayKey)
    const parts = dayKey.split('-').map(Number)
    if (parts.length === 3 && (parts[0] !== anchor.getFullYear() || parts[1] - 1 !== anchor.getMonth())) {
      setAnchor(new Date(parts[0], parts[1] - 1, 1))
    }
  }

  const headingLabel = isTodaySelected
    ? 'Today'
    : new Date(`${selectedDayKey}T12:00:00`).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })

  return (
    <div className="flex h-screen flex-col gap-2 bg-[var(--cc-surface)] p-3 text-sm text-[var(--cc-text)]">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <strong>{headingLabel}</strong>
          {!isTodaySelected ? (
            <button
              type="button"
              className="rounded border border-[var(--cc-border)] px-1.5 py-0.5 text-[10px]"
              onClick={() => {
                const now = new Date()
                setAnchor(now)
                setToday(now)
                setSelectedDayKey(dayKeyFromDate(now))
              }}
            >
              Today
            </button>
          ) : null}
        </div>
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
        selectedDayKey={selectedDayKey}
        eventDays={eventDays}
        onShift={(delta) => setAnchor((a) => shiftMonth(a, delta))}
        onToday={() => {
          const now = new Date()
          setAnchor(now)
          setToday(now)
          setSelectedDayKey(dayKeyFromDate(now))
        }}
        onSelectDay={handleSelectDay}
      />
      <ul className="flex flex-1 flex-col gap-1 overflow-y-auto" data-testid="flyout-agenda">
        {rows.length === 0 ? (
          <li className="opacity-70">{isTodaySelected ? 'Nothing scheduled today.' : `Nothing scheduled on ${selectedDayKey}.`}</li>
        ) : null}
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
          placeholder={isTodaySelected ? 'Quick add at the next hour' : `Quick add on ${selectedDayKey} (9:00)`}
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
