import type { CalendarEvent } from '@continuum/shared'
import { OpenMark } from '../illustrations/Marks'
import { formatEventTimeRange } from '../utils/timeFormat'

function displayTitle(title: string, redact: boolean): string {
  return redact ? '••••••••' : title
}

export function OpenDayButton({
  dateKey,
  pad,
  onOpenDay,
}: {
  dateKey: string
  pad: string
  onOpenDay?: (dateKey: string) => void
}) {
  return (
    <button
      type="button"
      className={`cc-open w-full rounded-md px-1 text-left text-sm font-medium hover:bg-[var(--cc-accent-soft)] ${pad}`}
      aria-label={`Open ${dateKey}, schedule an event`}
      onClick={() => onOpenDay?.(dateKey)}
    >
      <OpenMark />
      Open
    </button>
  )
}

export function EventRow({
  ev,
  bar,
  pad,
  redactTitles,
  use24HourFormat,
  dimmed,
  conflict,
  onSelectEvent,
}: {
  ev: CalendarEvent
  bar: string
  pad: string
  redactTitles: boolean
  use24HourFormat: boolean
  dimmed: boolean
  conflict?: boolean
  onSelectEvent?: (event: CalendarEvent) => void
}) {
  return (
    <li className={dimmed ? 'opacity-45' : undefined}>
      <button
        type="button"
        className={`flex w-full gap-2 rounded-md px-1 text-left hover:bg-[var(--cc-accent-soft)] ${pad} ${
          conflict ? 'ring-1 ring-amber-400/80 bg-amber-50/50 dark:bg-amber-950/20' : ''
        }`}
        aria-label={`${displayTitle(ev.title, redactTitles)}, ${formatEventTimeRange(ev.start, ev.end, use24HourFormat, ev.allDay)}${conflict ? ', scheduling conflict' : ''}`}
        onClick={() => onSelectEvent?.(ev)}
      >
        <span
          className="mt-0.5 w-1 shrink-0 self-stretch rounded-full"
          style={{ backgroundColor: conflict ? '#eab308' : bar, minHeight: '2.25rem' }}
          aria-hidden
        />
        {conflict ? (
          <span
            className="cc-conflict-badge mt-0.5 shrink-0"
            title="Scheduling conflict"
            aria-label="Scheduling conflict"
          >
            ⚠️
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span
            className="block truncate text-sm font-medium"
            style={{ color: 'var(--cc-text)' }}
          >
            {displayTitle(ev.title, redactTitles)}
          </span>
          <span className="block text-xs" style={{ color: 'var(--cc-muted)' }}>
            {formatEventTimeRange(ev.start, ev.end, use24HourFormat, ev.allDay)}
          </span>
        </span>
      </button>
    </li>
  )
}
