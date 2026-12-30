// Pure key → action mapping for desktop shortcuts (no imports: runs under node --test).

export type HotkeyAction =
  | 'palette'
  | 'create'
  | 'today'
  | 'view:agenda'
  | 'view:rolling'
  | 'view:month'
  | 'view:year'
  | 'search'
  | 'jump'
  | 'nextPeriod'
  | 'prevPeriod'
  | 'nextEvent'
  | 'prevEvent'
  | 'help'
  | 'undo'
  | 'redo'

export interface KeyLike {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

const VIEW_KEYS: Record<string, HotkeyAction> = {
  '1': 'view:agenda',
  '2': 'view:rolling',
  '3': 'view:month',
  '4': 'view:year',
}

/** Maps a keydown to a shortcut action. Plain-letter shortcuts are ignored while typing in a field. */
export function resolveHotkey(e: KeyLike, typing: boolean): HotkeyAction | null {
  const mod = Boolean(e.ctrlKey || e.metaKey)
  if (mod && !e.altKey && e.key.toLowerCase() === 'k') return 'palette'
  // Text fields keep their native undo; the app-level stack only handles edits made outside inputs.
  if (mod && !e.altKey && !typing) {
    const k = e.key.toLowerCase()
    if (k === 'z' && !e.shiftKey) return 'undo'
    if (k === 'y' || (k === 'z' && e.shiftKey)) return 'redo'
  }
  if (mod || e.altKey || typing) return null
  const key = e.key
  const lower = key.toLowerCase()
  if (VIEW_KEYS[key]) return VIEW_KEYS[key]
  switch (lower) {
    case 'c':
      return 'create'
    case 't':
      return 'today'
    case '/':
    case 'f':
      return 'search'
    case 'g':
      return 'jump'
    case 'n':
      return 'nextPeriod'
    case 'p':
      return 'prevPeriod'
    case 'j':
      return 'nextEvent'
    case 'k':
      return 'prevEvent'
    case '?':
      return 'help'
    default:
      return null
  }
}

/** Shifts a `YYYY-MM-DD` key by whole months, clamping to the last day of the target month. */
export function addMonthsKey(dateKey: string, months: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const target = y * 12 + (m - 1) + months
  const ty = Math.floor(target / 12)
  const tm = target % 12
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate()
  const day = Math.min(d, lastDay)
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * Index of the next (dir=1) or previous (dir=-1) event start strictly after/before the anchor (epoch ms).
 * `starts` must be sorted ascending. Returns -1 when there is none.
 */
export function stepEventIndex(starts: readonly number[], anchor: number, dir: 1 | -1): number {
  if (dir === 1) {
    for (let i = 0; i < starts.length; i++) if (starts[i]! > anchor) return i
    return -1
  }
  for (let i = starts.length - 1; i >= 0; i--) if (starts[i]! < anchor) return i
  return -1
}
