import { useMemo } from 'react'
import { densityLevel, yearDensity, type CalendarEvent } from '@continuum/shared'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEK_HEAD = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
/** Share of the accent colour for each density level (0 is the empty cell). */
const LEVEL_PCT = [0, 22, 45, 70, 100] as const

/** Year-at-a-glance: one small grid per month, shaded by how many events fall on each day. */
export function YearHeatmap({
  events,
  year,
  onPickDay,
}: {
  events: CalendarEvent[]
  year: number
  onPickDay: (dateKey: string) => void
}) {
  const { counts, max } = useMemo(() => yearDensity(events, year), [events, year])

  return (
    <section aria-label={`${year} at a glance`} className="grid max-h-[40vh] grid-cols-2 gap-3 overflow-y-auto p-2 sm:grid-cols-4 lg:grid-cols-6">
      {MONTH_NAMES.map((name, mo0) => {
        const dim = new Date(Date.UTC(year, mo0 + 1, 0)).getUTCDate()
        const lead = new Date(Date.UTC(year, mo0, 1)).getUTCDay()
        return (
          <div key={name} className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--cc-text)]">{name}</span>
            <div className="grid grid-cols-7 gap-0.5 text-[9px] text-[var(--cc-muted)]">
              {WEEK_HEAD.map((w, i) => (
                <span key={`${w}-${i}`} className="text-center">{w}</span>
              ))}
              {Array.from({ length: lead }, (_, i) => (
                <span key={`pad-${i}`} />
              ))}
              {Array.from({ length: dim }, (_, i) => {
                const d = i + 1
                const key = `${year}-${String(mo0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
                const n = counts[key] ?? 0
                const level = densityLevel(n, max)
                return (
                  <button
                    key={key}
                    type="button"
                    className="h-3 w-full rounded-sm border border-[var(--cc-border)] p-0"
                    style={{
                      backgroundColor: level === 0 ? 'transparent' : `color-mix(in srgb, var(--cc-accent) ${LEVEL_PCT[level]}%, transparent)`,
                    }}
                    title={`${key}: ${n} event${n === 1 ? '' : 's'}`}
                    aria-label={`${key}: ${n} event${n === 1 ? '' : 's'}`}
                    onClick={() => onPickDay(key)}
                  />
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}
