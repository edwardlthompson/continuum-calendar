export function getCountdownText(start: Date | null | undefined, now: Date = new Date()): string | null {
  if (!start) return null
  
  const startMs = start.getTime()
  if (isNaN(startMs)) return null
  
  const nowMs = now.getTime()
  const diffMs = startMs - nowMs
  
  if (diffMs > 0 && diffMs < 3600000) {
    const diffMins = Math.round(diffMs / 60000)
    return `starts in ${diffMins}m`
  }
  
  return null
}
