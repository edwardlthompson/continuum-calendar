// Natural-language quick-add: "Dentist tomorrow 3pm-4pm @Clinic #health" → structured fields.
// Pure and import-free so it runs under node --test and in every client.

export interface QuickAddResult {
  title: string
  /** Local calendar date, YYYY-MM-DD. Undefined when the text names no day. */
  date?: string
  /** 24h local time, HH:MM. */
  startTime?: string
  endTime?: string
  location?: string
  tags: string[]
}

const WEEKDAY_WORDS: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6,
}
const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
}

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

function addDays(y: number, m: number, d: number, n: number): string {
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

/** Converts "3", "3:30", "3pm", "12am" into 24h HH:MM. Null when out of range. */
function to24h(hourRaw: string, minRaw: string | undefined, meridiem: string | undefined): string | null {
  let h = Number(hourRaw)
  const min = minRaw === undefined ? 0 : Number(minRaw)
  if (min > 59) return null
  const mer = meridiem?.toLowerCase()
  if (mer) {
    if (h < 1 || h > 12) return null
    if (mer === 'pm' && h !== 12) h += 12
    if (mer === 'am' && h === 12) h = 0
  } else if (h > 23) {
    return null
  }
  return `${pad(h)}:${pad(min)}`
}

const TIME_RANGE =
  /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i
const TIME_SINGLE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/i

function extractTime(text: string): { rest: string; start?: string; end?: string } {
  const range = TIME_RANGE.exec(text)
  if (range) {
    // A bare "9-10" is ambiguous; only treat it as a time range when a colon or meridiem is present.
    const looksTimed = Boolean(range[1] && (range[2] || range[3] || range[5] || range[6]))
    if (looksTimed) {
      const endMer = range[6] ?? undefined
      const startMer = range[3] ?? endMer
      const start = to24h(range[1]!, range[2], startMer)
      const end = to24h(range[4]!, range[5], endMer)
      if (start && end) {
        return { rest: text.replace(range[0], ' '), start, end }
      }
    }
  }
  const single = TIME_SINGLE.exec(text)
  if (single) {
    const start = single[1]
      ? to24h(single[1], single[2], single[3])
      : to24h(single[4]!, single[5], undefined)
    if (start) return { rest: text.replace(single[0], ' '), start }
  }
  return { rest: text }
}

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number)
  const total = (h! * 60 + m! + minutes) % (24 * 60)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

/** Parses free text into an event draft. `now` anchors relative words like "tomorrow" and weekdays. */
export function parseQuickAdd(input: string, now: Date = new Date()): QuickAddResult {
  let text = input.trim()
  const tags: string[] = []
  let location: string | undefined

  text = text.replace(/#([\p{L}\p{N}_-]+)/gu, (_, tag: string) => {
    tags.push(tag.toLowerCase())
    return ' '
  })
  text = text.replace(/@"([^"]+)"|@(\S+)/, (_, quoted?: string, bare?: string) => {
    location = (quoted ?? bare ?? '').trim() || undefined
    return ' '
  })

  const timed = extractTime(text)
  text = timed.rest

  let date: string | undefined
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  const d = now.getDate()
  const dow = now.getDay()
  const take = (re: RegExp, fn: (match: RegExpExecArray) => string | undefined) => {
    if (date) return
    const hit = re.exec(text)
    if (!hit) return
    const found = fn(hit)
    if (!found) return
    date = found
    text = text.replace(hit[0], ' ')
  }

  take(/\b(\d{4})-(\d{2})-(\d{2})\b/, mt => ymd(Number(mt[1]), Number(mt[2]), Number(mt[3])))
  take(/\btoday\b/i, () => ymd(y, m, d))
  take(/\b(tomorrow|tmr|tmrw)\b/i, () => addDays(y, m, d, 1))
  take(/\bnext\s+(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i, mt => {
    const target = WEEKDAY_WORDS[mt[1]!.toLowerCase()]!
    const ahead = ((target - dow + 7) % 7) || 7
    return addDays(y, m, d, ahead)
  })
  take(/\b(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i, mt => {
    const target = WEEKDAY_WORDS[mt[1]!.toLowerCase()]!
    return addDays(y, m, d, (target - dow + 7) % 7)
  })
  take(/\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i, mt => {
    const month = MONTHS[mt[1]!.toLowerCase().replace('.', '')]!
    const day = Number(mt[2])
    if (day < 1 || day > 31) return undefined
    const year = new Date(y, month - 1, day) < new Date(y, m - 1, d) ? y + 1 : y
    return ymd(year, month, day)
  })
  take(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, mt => {
    const month = Number(mt[1])
    const day = Number(mt[2])
    if (month < 1 || month > 12 || day < 1 || day > 31) return undefined
    return ymd(mt[3] ? Number(mt[3]) : y, month, day)
  })

  const title = text
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, '')
    .trim()

  const result: QuickAddResult = { title, tags: [...new Set(tags)] }
  if (date) result.date = date
  if (location) result.location = location
  if (timed.start) {
    result.startTime = timed.start
    result.endTime = timed.end ?? addMinutes(timed.start, 60)
  }
  return result
}
