import type { EventContentArg } from '@fullcalendar/core'
import { mapProviderUrl } from '../lib/mapProviders'
import { getCountdownText } from './countdown'

/**
 * FullCalendar event-content renderer for the rolling week grid.
 * Kept in its own module so RollingWeekView stays within the 300-line budget.
 */
export function renderWeekEventContent(arg: EventContentArg) {
  const event = arg.event
  const conflict = Boolean(arg.event.extendedProps.conflict)
  const location = arg.event.extendedProps.location as string | undefined
  const countdown = getCountdownText(event.start)

  return (
    <div className="fc-event-main-frame flex h-full min-h-0 items-start gap-0.5 overflow-hidden px-0.5">
      {conflict ? (
        <span
          className="cc-conflict-badge shrink-0 text-[11px] leading-none"
          title="Scheduling conflict"
          aria-label="Scheduling conflict"
        >
          ⚠️
        </span>
      ) : null}
      <div className="fc-event-title-container min-w-0 flex-1">
        <div className="fc-event-title fc-sticky-title truncate text-xs font-medium">
          {arg.event.title}
        </div>
        <div className="flex items-center gap-1 truncate text-[10px] opacity-90">
          {arg.timeText ? <div>{arg.timeText}</div> : null}
          {countdown && <div className="text-blue-500 font-bold">{countdown}</div>}
          {location && (
            <a
              href={mapProviderUrl('osm', { query: location })}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              title={`Open ${location} in maps`}
            >
              📍
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
