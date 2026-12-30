/** User-facing keyboard shortcut catalog (single source of truth). */
export type DesktopHotkeyEntry = {
  label: string
  hint: string
}

export const DESKTOP_HOTKEY_CATALOG: DesktopHotkeyEntry[] = [
  { label: 'Create event', hint: 'C' },
  { label: 'Today', hint: 'T' },
  { label: 'Next period', hint: 'N' },
  { label: 'Previous period', hint: 'P' },
  { label: 'Next event', hint: 'J' },
  { label: 'Previous event', hint: 'K' },
  { label: 'Agenda view', hint: '1' },
  { label: 'Week view', hint: '2' },
  { label: 'Month view', hint: '3' },
  { label: 'Year view', hint: '4' },
  { label: 'Search events', hint: '/ or F' },
  { label: 'Go to date', hint: 'G' },
  { label: 'Command palette', hint: 'Ctrl+K' },
  { label: 'Shortcut help', hint: '?' },
]

export function hotkeyTitle(label: string, hint: string): string {
  return `${label} (${hint})`
}
