import { useMemo } from 'react'
import { timeZoneRuler } from '@continuum/shared'

/**
 * Two 24-hour strips: the home clock and a comparison zone, aligned by instant.
 * Each cell in the comparison strip shows the hour there; a "+1"/"−1" marks a different calendar day.
 */
export function TimezoneRuler({
  homeZone,
  otherZone,
  dateKey,
}: {
  homeZone: string
  otherZone: string
  dateKey: string
}) {
  const rows = useMemo(() => timeZoneRuler(homeZone, otherZone, dateKey), [homeZone, otherZone, dateKey])
  if (!rows) return null
  const pad = (h: number) => String(h).padStart(2, '0')
  return (
    <div aria-label={`Time zone ruler: ${homeZone} and ${otherZone}`} className="mb-2 grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-0.5 text-[10px] text-[var(--cc-muted)]">
      <span className="truncate text-right" title={homeZone}>Home</span>
      <div className="grid gap-px" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
        {rows.map((r) => (
          <span key={`h-${r.homeHour}`} className="text-center">{pad(r.homeHour)}</span>
        ))}
      </div>
      <span className="truncate text-right" title={otherZone}>{otherZone.split('/').pop()?.replace(/_/g, ' ')}</span>
      <div className="grid gap-px" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
        {rows.map((r) => (
          <span
            key={`o-${r.homeHour}`}
            className="rounded-sm bg-[var(--cc-accent-soft,transparent)] text-center"
            title={`${pad(r.homeHour)}:00 home = ${pad(r.otherHour)}:00 there${r.dayShift ? (r.dayShift > 0 ? ' (next day)' : ' (previous day)') : ''}`}
          >
            {pad(r.otherHour)}
            {r.dayShift > 0 ? '+' : r.dayShift < 0 ? '−' : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
