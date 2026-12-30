export type PaletteCommandId =
  | 'agenda'
  | 'week'
  | 'month'
  | 'year'
  | 'today'
  | 'settings'
  | 'new'
  | 'print'
  | 'print-agenda'
  | 'print-week'
  | 'save-stamp'
  /** `stamp:<id>` inserts a saved stamp as a new event draft. */
  | `stamp:${string}`

export type PaletteCommand = {
  id: PaletteCommandId
  label: string
}

export const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'today', label: 'Go to today' },
  { id: 'settings', label: 'Settings' },
  { id: 'new', label: 'New event' },
  { id: 'print', label: 'Print view' },
  { id: 'print-agenda', label: 'Print agenda sheet' },
  { id: 'print-week', label: 'Print weekly sheet' },
]

/** Filter by command label/id. Never treats free text as an event to create. */
export function filterPaletteCommands(query: string, commands: PaletteCommand[] = PALETTE_COMMANDS): PaletteCommand[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...commands]
  return commands.filter((c) => c.label.toLowerCase().includes(q) || c.id.includes(q))
}

export const SAVE_STAMP_COMMAND: PaletteCommand = { id: 'save-stamp', label: 'Save current event as stamp' }

/** One "Insert stamp" command per saved stamp (name only; ids stay internal). */
export function stampPaletteCommands(stamps: ReadonlyArray<{ id: string; name: string }>): PaletteCommand[] {
  return stamps.map((s) => ({ id: `stamp:${s.id}` as PaletteCommandId, label: `Insert stamp: ${s.name}` }))
}
