// Reusable event "stamps": a named draft that fills title, duration, place and tags. Pure; no imports.

export interface EventTemplate {
  id: string
  name: string
  title: string
  durationMinutes: number
  location?: string
  tags?: string[]
}

export interface TemplateDraft {
  title: string
  start: string
  end: string
  location?: string
  tags?: string[]
}

/** Local `YYYY-MM-DDTHH:mm` values for a template placed on a day at a time. */
export function applyTemplate(t: EventTemplate, dateKey: string, startTime = '09:00'): TemplateDraft {
  const [h, m] = startTime.split(':').map(Number)
  const startMin = (h ?? 9) * 60 + (m ?? 0)
  const endMin = startMin + Math.max(5, t.durationMinutes)
  const toLocal = (min: number) => {
    const dayOffset = Math.floor(min / (24 * 60))
    const within = min % (24 * 60)
    const d = new Date(Date.UTC(...(dateKey.split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))) as [number, number, number])))
    d.setUTCDate(d.getUTCDate() + dayOffset)
    const day = d.toISOString().slice(0, 10)
    return `${day}T${String(Math.floor(within / 60)).padStart(2, '0')}:${String(within % 60).padStart(2, '0')}`
  }
  return {
    title: t.title,
    start: toLocal(startMin),
    end: toLocal(endMin),
    ...(t.location ? { location: t.location } : {}),
    ...(t.tags?.length ? { tags: [...t.tags] } : {}),
  }
}

/** Parses stored templates, dropping anything malformed. */
export function parseTemplates(raw: string | null | undefined): EventTemplate[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  return data.flatMap((x): EventTemplate[] => {
    if (!x || typeof x !== 'object') return []
    const t = x as Record<string, unknown>
    if (typeof t.id !== 'string' || typeof t.name !== 'string' || typeof t.title !== 'string') return []
    const dur = typeof t.durationMinutes === 'number' && Number.isFinite(t.durationMinutes) ? t.durationMinutes : 60
    const tags = Array.isArray(t.tags) ? t.tags.filter((g): g is string => typeof g === 'string') : undefined
    return [{
      id: t.id,
      name: t.name,
      title: t.title,
      durationMinutes: Math.min(24 * 60, Math.max(5, dur)),
      ...(typeof t.location === 'string' && t.location ? { location: t.location } : {}),
      ...(tags?.length ? { tags } : {}),
    }]
  })
}

export const MAX_EVENT_TEMPLATES = 20

export type TemplateInput = Omit<EventTemplate, 'id'>

/** Minutes between two local `YYYY-MM-DDTHH:mm` values, or null when either is malformed or the end is not after the start. */
function minutesBetween(start: string, end: string): number | null {
  const re = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
  const a = re.exec(start)
  const b = re.exec(end)
  if (!a || !b) return null
  const ms = (m: RegExpExecArray) => Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!)
  const diff = (ms(b) - ms(a)) / 60_000
  return diff > 0 ? diff : null
}

/** Builds a stamp from a timed draft; null for all-day or reversed/empty ranges. */
export function templateFromDraft(draft: {
  title: string
  start: string
  end: string
  location?: string
  tags?: string[]
}): TemplateInput | null {
  const title = draft.title.trim()
  const duration = minutesBetween(draft.start, draft.end)
  if (!title || duration === null) return null
  return {
    name: title,
    title,
    durationMinutes: Math.min(24 * 60, Math.max(5, duration)),
    ...(draft.location?.trim() ? { location: draft.location.trim() } : {}),
    ...(draft.tags?.length ? { tags: [...draft.tags] } : {}),
  }
}

/** Adds a stamp; a stamp with the same name is replaced, and the list is capped (oldest dropped). */
export function addEventTemplate(list: EventTemplate[], input: TemplateInput, id: string): EventTemplate[] {
  const without = list.filter((t) => t.name.toLowerCase() !== input.name.toLowerCase())
  return [{ ...input, id }, ...without].slice(0, MAX_EVENT_TEMPLATES)
}

export function removeEventTemplate(list: EventTemplate[], id: string): EventTemplate[] {
  return list.filter((t) => t.id !== id)
}

export function serializeTemplates(list: EventTemplate[]): string {
  return JSON.stringify(list.slice(0, MAX_EVENT_TEMPLATES))
}
