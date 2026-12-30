// Pure RFC 5545 reader helpers (no imports: runs under node --test).
// Handles line unfolding, parameters, TEXT escapes, TZID/floating/UTC date-times, EXDATE, STATUS, and nested VALARMs.

export interface IcsProperty {
  name: string
  params: Record<string, string>
  value: string
}

/** Joins folded continuation lines (CRLF/LF followed by a space or tab). */
export function unfoldIcs(ics: string): string[] {
  const lines: string[] = []
  for (const line of ics.split(/\r\n|\n|\r/)) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1)
    } else if (line.length > 0) {
      lines.push(line)
    }
  }
  return lines
}

/** Splits `NAME;PARAM=V:value` honouring quoted parameter values that may contain `:` or `;`. */
export function parseIcsProperty(line: string): IcsProperty | null {
  let inQuote = false
  let colon = -1
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') inQuote = !inQuote
    else if (c === ':' && !inQuote) {
      colon = i
      break
    }
  }
  if (colon < 0) return null
  const segments: string[] = []
  let buf = ''
  inQuote = false
  for (const c of line.slice(0, colon)) {
    if (c === '"') inQuote = !inQuote
    if (c === ';' && !inQuote) {
      segments.push(buf)
      buf = ''
    } else buf += c
  }
  segments.push(buf)
  const params: Record<string, string> = {}
  for (const seg of segments.slice(1)) {
    const eq = seg.indexOf('=')
    if (eq > 0) params[seg.slice(0, eq).toUpperCase()] = seg.slice(eq + 1).replace(/^"|"$/g, '')
  }
  return { name: segments[0].trim().toUpperCase(), params, value: line.slice(colon + 1) }
}

/** Decodes RFC 5545 TEXT escapes (`\n`, `\,`, `\;`, `\\`). */
export function unescapeIcsText(value: string): string {
  return value.replace(/\\(.)/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))
}

const WALL_RE = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/

function offsetMs(utcMs: number, timeZone: string): number | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    const p: Record<string, number> = {}
    for (const part of fmt.formatToParts(new Date(utcMs))) {
      if (part.type !== 'literal') p[part.type] = Number(part.value)
    }
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
    return asUtc - Math.floor(utcMs / 1000) * 1000
  } catch {
    return null
  }
}

/** Converts a wall-clock time in an IANA zone to a UTC ISO instant. Null when the zone is unknown. */
export function wallTimeInZoneToIso(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  s: number,
  timeZone: string,
): string | null {
  let guess = Date.UTC(y, mo - 1, d, h, mi, s)
  for (let i = 0; i < 2; i++) {
    const off = offsetMs(guess, timeZone)
    if (off === null) return null
    guess = Date.UTC(y, mo - 1, d, h, mi, s) - off
  }
  return new Date(guess).toISOString()
}

export interface IcsDateValue {
  /** `YYYY-MM-DD` for all-day, otherwise a UTC ISO instant. */
  iso: string
  allDay: boolean
  /** Local calendar day (`YYYY-MM-DD`) used for EXDATE matching. */
  dayKey: string
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** Parses a DATE or DATE-TIME value. TZID wins over floating; `Z` is UTC. */
export function parseIcsDateValue(value: string, params: Record<string, string> = {}): IcsDateValue | null {
  const v = value.trim()
  if (/^\d{8}$/.test(v)) {
    const iso = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`
    return { iso, allDay: true, dayKey: iso }
  }
  const m = v.match(WALL_RE)
  if (!m) return null
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number)
  if (m[7] === 'Z') {
    const instant = new Date(Date.UTC(y, mo - 1, d, h, mi, s))
    const dayKey = `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}`
    return { iso: instant.toISOString(), allDay: false, dayKey }
  }
  const dayKey = `${y}-${pad(mo)}-${pad(d)}`
  const tzid = params.TZID
  const zoned = tzid ? wallTimeInZoneToIso(y, mo, d, h, mi, s, tzid) : null
  if (zoned) return { iso: zoned, allDay: false, dayKey }
  // Floating time (or unknown TZID): the viewer's local wall clock.
  return { iso: new Date(y, mo - 1, d, h, mi, s).toISOString(), allDay: false, dayKey }
}

export interface IcsBuildOptions {
  calendarId: string
  source: string
  readOnly: boolean
  /** Returns true for Google Birthdays labels (injected so this module stays import-free). */
  isBirthdayLabel: (label?: string) => boolean
}

export interface IcsBuiltEvent {
  id: string
  calendarId: string
  source: string
  eventType?: 'birthday' | 'task'
  title: string
  description?: string
  location?: string
  start: string
  end: string
  allDay: boolean
  readOnly: boolean
  recurrence?: string[]
  recurrenceExceptions?: string[]
  attendees?: { email: string; displayName?: string; responseStatus?: string }[]
  reminders?: IcsReminder[] | undefined
}

/** Same shape as `EventReminder` in @continuum/shared (kept local so this module stays import-free). */
export interface IcsReminder {
  /** Minutes before start. */
  minutes: number
  method: 'popup' | 'email' | 'sms' | 'alarm'
}

const DURATION_RE = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/

/** RFC 5545 DURATION (e.g. `-PT15M`, `PT0S`, `-P1DT2H`) → signed seconds, or null when malformed. */
export function parseIcsDurationSeconds(value: string): number | null {
  const m = DURATION_RE.exec(value.trim().toUpperCase())
  if (!m) return null
  const [, sign, w, d, h, min, s] = m
  if (w === undefined && d === undefined && h === undefined && min === undefined && s === undefined) return null
  const total =
    Number(w ?? 0) * 604800 + Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0)
  return sign === '-' ? -total : total
}

const ALARM_METHOD: Record<string, IcsReminder['method']> = {
  DISPLAY: 'popup',
  EMAIL: 'email',
  AUDIO: 'alarm',
}

/**
 * Maps VALARM components to reminders "minutes before start". Supports relative triggers anchored
 * to START (default) or END, and absolute DATE-TIME triggers. Alarms that fire after the start,
 * use an unknown ACTION, or have a malformed TRIGGER are dropped (Continuum can't represent them).
 */
export function remindersFromAlarms(
  alarms: IcsProperty[][],
  startIso: string,
  endIso: string,
): IcsReminder[] | undefined {
  const startMs = Date.parse(startIso)
  const endMs = Date.parse(endIso)
  if (Number.isNaN(startMs)) return undefined
  const out: IcsReminder[] = []
  const seen = new Set<string>()
  for (const props of alarms) {
    const action = firstValue(props, 'ACTION')?.value.trim().toUpperCase() ?? ''
    const method = ALARM_METHOD[action]
    const trigger = firstValue(props, 'TRIGGER')
    if (!method || !trigger) continue
    let fireMs: number | null = null
    if (trigger.params.VALUE?.toUpperCase() === 'DATE-TIME') {
      const abs = parseIcsDateValue(trigger.value, trigger.params)
      fireMs = abs ? Date.parse(abs.iso) : null
    } else {
      const seconds = parseIcsDurationSeconds(trigger.value)
      const anchor = trigger.params.RELATED?.toUpperCase() === 'END' ? endMs : startMs
      if (seconds !== null && !Number.isNaN(anchor)) fireMs = anchor + seconds * 1000
    }
    if (fireMs === null || Number.isNaN(fireMs)) continue
    const minutes = Math.round((startMs - fireMs) / 60_000)
    if (minutes < 0) continue
    const key = `${minutes}:${method}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ minutes, method })
  }
  return out.length > 0 ? out : undefined
}

/**
 * Serializes reminders as VALARM blocks ("minutes before start" → `TRIGGER:-PT<n>M`).
 * `alarm` → AUDIO; popup/email/sms → DISPLAY (RFC 5545 has no SMS action; reimporting yields popup).
 */
export function alarmLinesForReminders(reminders: IcsReminder[] | undefined): string[] {
  const out: string[] = []
  for (const r of reminders ?? []) {
    if (!Number.isFinite(r.minutes) || r.minutes < 0) continue
    const audio = r.method === 'alarm'
    out.push('BEGIN:VALARM', `ACTION:${audio ? 'AUDIO' : 'DISPLAY'}`, `TRIGGER:-PT${Math.round(r.minutes)}M`)
    if (!audio) out.push('DESCRIPTION:Reminder')
    out.push('END:VALARM')
  }
  return out
}

function attendeesFrom(props: IcsProperty[]): IcsBuiltEvent['attendees'] {
  const list = props
    .filter(p => p.name === 'ATTENDEE')
    .map(p => {
      const email = p.value.replace(/^mailto:/i, '').trim()
      const displayName = p.params.CN ? unescapeIcsText(p.params.CN) : undefined
      const partstat = p.params.PARTSTAT?.toLowerCase()
      const responseStatus =
        partstat === 'accepted' ? 'accepted'
        : partstat === 'declined' ? 'declined'
        : partstat === 'tentative' ? 'tentative'
        : partstat ? 'needsAction'
        : undefined
      return { email, displayName, responseStatus }
    })
    .filter(a => a.email.includes('@'))
  return list.length > 0 ? list : undefined
}

function firstValue(props: IcsProperty[], name: string): IcsProperty | undefined {
  return props.find(p => p.name === name)
}

function nextDayIso(dateIso: string): string {
  const [y, mo, d] = dateIso.split('-').map(Number)
  const t = new Date(Date.UTC(y, mo - 1, d + 1))
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

function buildEvent(
  props: IcsProperty[],
  index: number,
  calName: string | undefined,
  opts: IcsBuildOptions,
  isTask: boolean,
  alarms: IcsProperty[][] = [],
): IcsBuiltEvent | null {
  const status = firstValue(props, 'STATUS')?.value.trim().toUpperCase()
  if (status === 'CANCELLED') return null
  // VTODO: a task is shown at its DUE time when it has no DTSTART; completed tasks are skipped.
  if (isTask && status === 'COMPLETED') return null
  const startProp = firstValue(props, 'DTSTART') ?? (isTask ? firstValue(props, 'DUE') : undefined)
  if (!startProp) return null
  const start = parseIcsDateValue(startProp.value, startProp.params)
  if (!start) return null
  const endProp = firstValue(props, 'DTEND') ?? (isTask ? firstValue(props, 'DUE') : undefined)
  const end = endProp && endProp !== startProp ? parseIcsDateValue(endProp.value, endProp.params) : null
  const endIso = end?.iso ?? (start.allDay ? nextDayIso(start.iso) : start.iso)
  const uid = firstValue(props, 'UID')?.value.trim()
  const rrule = firstValue(props, 'RRULE')?.value.trim()
  const exceptions = props
    .filter(p => p.name === 'EXDATE')
    .flatMap(p => p.value.split(',').map(v => parseIcsDateValue(v, p.params)?.dayKey))
    .filter((k): k is string => Boolean(k))
  // Google "Birthdays" exports name the calendar via X-WR-CALNAME; tag them so the birthday toggle applies.
  const isBirthday = opts.isBirthdayLabel(calName) || opts.isBirthdayLabel(uid)
  const description = firstValue(props, 'DESCRIPTION')
  const location = firstValue(props, 'LOCATION')
  return {
    id: uid ?? `ics-${Date.now()}-${index}`,
    calendarId: opts.calendarId,
    source: opts.source,
    ...(isBirthday ? { eventType: 'birthday' as const } : isTask ? { eventType: 'task' } : {}),
    title: unescapeIcsText(firstValue(props, 'SUMMARY')?.value ?? '(No title)'),
    description: description ? unescapeIcsText(description.value) : undefined,
    location: location ? unescapeIcsText(location.value) : undefined,
    start: start.iso,
    end: endIso,
    allDay: start.allDay,
    readOnly: opts.readOnly,
    recurrence: rrule ? [`RRULE:${rrule}`] : undefined,
    recurrenceExceptions: exceptions.length > 0 ? exceptions : undefined,
    attendees: attendeesFrom(props),
    reminders: remindersFromAlarms(alarms, start.iso, endIso),
  }
}

/** Parses every top-level VEVENT. Nested components (VALARM, …) never leak into the event's fields. */
export function buildIcsEvents(ics: string, opts: IcsBuildOptions): IcsBuiltEvent[] {
  const events: IcsBuiltEvent[] = []
  const lines = unfoldIcs(ics)
  const calNameLine = lines.map(parseIcsProperty).find(p => p?.name === 'X-WR-CALNAME')
  const calName = calNameLine ? unescapeIcsText(calNameLine.value).trim() : undefined
  let current: IcsProperty[] | null = null
  let currentKind: 'VEVENT' | 'VTODO' | null = null
  // VALARMs nested directly in the current VEVENT/VTODO (depth 1); their props are kept apart from the event's.
  let currentAlarms: IcsProperty[][] = []
  let alarmProps: IcsProperty[] | null = null
  let nestedDepth = 0
  let index = 0
  for (const line of lines) {
    const prop = parseIcsProperty(line)
    if (!prop) continue
    const component = prop.value.trim().toUpperCase()
    if (prop.name === 'BEGIN') {
      if (current) {
        if (nestedDepth === 0 && component === 'VALARM') alarmProps = []
        nestedDepth += 1
      } else if (component === 'VEVENT' || component === 'VTODO') {
        current = []
        currentKind = component
        currentAlarms = []
      }
      continue
    }
    if (prop.name === 'END') {
      if (nestedDepth > 0) {
        nestedDepth -= 1
        if (nestedDepth === 0 && alarmProps && component === 'VALARM') {
          currentAlarms.push(alarmProps)
          alarmProps = null
        }
      } else if (current && component === currentKind) {
        const built = buildEvent(current, index++, calName, opts, currentKind === 'VTODO', currentAlarms)
        if (built) events.push(built)
        current = null
        currentKind = null
        currentAlarms = []
      }
      continue
    }
    if (current && nestedDepth === 0) current.push(prop)
    else if (alarmProps && nestedDepth === 1) alarmProps.push(prop)
  }
  return events
}
