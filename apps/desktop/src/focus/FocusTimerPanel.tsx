import { useEffect, useMemo, useRef, useState } from 'react'
import {
  advanceElapsed,
  focusPhaseAt,
  focusTransitionLabel,
  formatFocusRemaining,
  planFocusSegments,
  type FocusPhase,
} from './focusTimer'
import { ensurePermission } from '../services/notifications'

/** OS notification for a segment boundary. Silent when permission is missing or unsupported. */
function notifyFocus(label: string, title: string): void {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    new Notification(label, { body: title || 'Focus timer' })
  } catch {
    // Notifications can throw in some webviews; the on-screen label still updates.
  }
}

interface FocusTimerPanelProps {
  title: string
  blockMs: number
  onClose: () => void
}

/** Focus timer for one event block. Work/break cycles are computed by `focusTimer.ts`. */
export function FocusTimerPanel({ title, blockMs, onClose }: FocusTimerPanelProps) {
  const plan = useMemo(() => planFocusSegments(blockMs), [blockMs])
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const lastTick = useRef(0)

  const phase = focusPhaseAt(plan, elapsed)
  const prevPhase = useRef<FocusPhase>(phase)
  useEffect(() => {
    const label = focusTransitionLabel(prevPhase.current, phase)
    prevPhase.current = phase
    if (label) notifyFocus(label, title)
    // Only segment boundaries matter; `phase` is re-derived each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase.index, phase.done])
  // Derived, not stored: a finished block stops ticking without an effect that sets state.
  const active = running && !phase.done

  useEffect(() => {
    if (!active) return
    lastTick.current = Date.now()
    const id = window.setInterval(() => {
      const now = Date.now()
      setElapsed((e) => advanceElapsed(e, lastTick.current, now, true))
      lastTick.current = now
    }, 1000)
    return () => window.clearInterval(id)
  }, [active])

  const label = phase.done ? 'Block finished' : phase.kind === 'work' ? 'Focus' : 'Break'

  return (
    <section
      aria-label="Focus timer"
      className="mb-3 rounded-lg border border-[var(--cc-border)] p-3 text-sm"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate font-medium" title={title}>
          Focus: {title || 'Untitled event'}
        </span>
        <button type="button" className="text-xs underline" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="mb-2 font-mono text-2xl tabular-nums" aria-live="polite">
        {label} {phase.done ? '' : formatFocusRemaining(phase.remainingMs)}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded border border-[var(--cc-border)] px-3 py-1"
          disabled={phase.done}
          onClick={() => {
            if (!active) void ensurePermission()
            setRunning(!active)
          }}
        >
          {active ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start'}
        </button>
        <button
          type="button"
          className="rounded border border-[var(--cc-border)] px-3 py-1"
          disabled={phase.done}
          onClick={() => {
            if (phase.index >= 0) setElapsed(plan[phase.index].endMs)
          }}
        >
          Skip {phase.kind === 'work' ? 'to break' : 'segment'}
        </button>
        <button
          type="button"
          className="rounded border border-[var(--cc-border)] px-3 py-1"
          onClick={() => {
            setRunning(false)
            setElapsed(0)
          }}
        >
          Reset
        </button>
      </div>
    </section>
  )
}
