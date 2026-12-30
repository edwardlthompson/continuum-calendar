// Search and saved-filter helpers for event lists (pure; imports only types).
import type { CalendarEvent } from './events.ts'

/**
 * Matches free text against title, location, description and tags. A query starting with `#`
 * matches tags only (`#health` finds events tagged health). Empty query matches everything.
 */
export function eventMatchesQuery(event: CalendarEvent, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const tags = (event.tags ?? []).map(t => t.toLowerCase())
  if (q.startsWith('#')) {
    const tag = q.slice(1)
    return tag.length > 0 && tags.includes(tag)
  }
  if (tags.some(t => t.includes(q))) return true
  return [event.title, event.location, event.description].some(s => s?.toLowerCase().includes(q))
}

/** Tags in use across events, most used first (ties alphabetical). */
export function collectTags(events: CalendarEvent[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) {
    for (const raw of new Set((ev.tags ?? []).map(t => t.trim().toLowerCase()).filter(Boolean))) {
      counts.set(raw, (counts.get(raw) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
