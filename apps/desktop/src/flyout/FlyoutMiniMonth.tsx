import { miniMonthWeeks, weekdayLabels, type MiniMonthDay } from './miniMonth'

interface Props {
  anchor: Date
  today: Date
  /** Currently selected day key (YYYY-MM-DD). */
  selectedDayKey: string
  /** Day keys (YYYY-MM-DD) that have at least one event starting on them. */
  eventDays: Set<string>
  onShift: (delta: number) => void
  onToday: () => void
  onSelectDay: (dayKey: string) => void
}

/** Compact month grid with prev/next controls and selectable day cells. */
export function FlyoutMiniMonth({ anchor, today, selectedDayKey, eventDays, onShift, onToday, onSelectDay }: Props) {
  const weeks = miniMonthWeeks(anchor, today, 1)
  const labels = weekdayLabels(1)
  const title = anchor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const btn = 'rounded border border-[var(--cc-border)] px-1.5 text-xs'
  return (
    <section aria-label="Mini month" data-testid="flyout-mini-month" className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <button type="button" className={btn} aria-label="Previous month" onClick={() => onShift(-1)}>‹</button>
        <button type="button" className="text-xs font-semibold" onClick={onToday}>{title}</button>
        <button type="button" className={btn} aria-label="Next month" onClick={() => onShift(1)}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-px text-center text-[10px]">
        {labels.map((l) => (
          <span key={l} className="opacity-60">{l.slice(0, 2)}</span>
        ))}
        {weeks.flat().map((d) => (
          <DayCell
            key={d.key}
            day={d}
            hasEvent={eventDays.has(d.key)}
            selected={d.key === selectedDayKey}
            onSelect={() => onSelectDay(d.key)}
          />
        ))}
      </div>
    </section>
  )
}

function DayCell({
  day,
  hasEvent,
  selected,
  onSelect,
}: {
  day: MiniMonthDay
  hasEvent: boolean
  selected: boolean
  onSelect: () => void
}) {
  const cls = [
    'relative rounded py-0.5 transition-colors hover:bg-[var(--cc-border)]/40',
    day.inMonth ? '' : 'opacity-35',
    day.isToday ? 'bg-[var(--cc-accent,#2a9d8f)] text-white' : '',
    selected && !day.isToday ? 'ring-1 ring-[var(--cc-accent,#2a9d8f)] font-semibold' : '',
    selected && day.isToday ? 'ring-1 ring-white/80 font-semibold' : '',
  ].join(' ')
  return (
    <button
      type="button"
      className={cls}
      data-day={day.key}
      data-today={day.isToday ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {day.day}
      {hasEvent ? <span aria-hidden className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current" /> : null}
    </button>
  )
}
