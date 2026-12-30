import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Tracks actual rendered heights of mounted agenda day sections via ResizeObserver so the
 * virtualized scroll spacer self-corrects from estimates as sections come into view.
 */
export function useMeasuredHeights() {
  const [measured, setMeasured] = useState<Record<string, number>>({})
  const observerRef = useRef<ResizeObserver | null>(null)
  const nodesRef = useRef<Map<string, Element>>(new Map())

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      setMeasured((prev) => {
        let changed = false
        let next = prev
        for (const entry of entries) {
          const key = entry.target.getAttribute('data-agenda-date')
          if (!key) continue
          const h = Math.round(entry.contentRect.height)
          if (h > 0 && Math.abs((prev[key] ?? 0) - h) >= 2) {
            if (!changed) {
              next = { ...prev }
              changed = true
            }
            next[key] = h
          }
        }
        return next
      })
    })
    observerRef.current = ro
    for (const el of nodesRef.current.values()) ro.observe(el)
    return () => {
      ro.disconnect()
      observerRef.current = null
    }
  }, [])

  const bindSection = useCallback((dateKey: string) => {
    return (el: HTMLLIElement | null) => {
      const prev = nodesRef.current.get(dateKey)
      if (prev && prev !== el) {
        observerRef.current?.unobserve(prev)
        nodesRef.current.delete(dateKey)
      }
      if (el) {
        nodesRef.current.set(dateKey, el)
        observerRef.current?.observe(el)
      }
    }
  }, [])

  return { measured, bindSection }
}
