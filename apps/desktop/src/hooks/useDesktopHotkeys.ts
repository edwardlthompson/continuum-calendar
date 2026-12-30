import { useEffect, useRef } from 'react'
import type { MainView } from '../components/CalendarToolbar'
import { resolveHotkey, type HotkeyAction } from './hotkeyKeymap'

function typingInField(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

export interface DesktopHotkeyHandlers {
  enabled?: boolean
  onCreate: () => void
  onToday: () => void
  onView: (view: MainView) => void
  onSearch: () => void
  onJump: () => void
  onPalette?: () => void
  onStepPeriod: (dir: 1 | -1) => void
  onStepEvent: (dir: 1 | -1) => void
  onHelp: () => void
  onUndo: () => void
  onRedo: () => void
}

const VIEW_BY_ACTION: Partial<Record<HotkeyAction, MainView>> = {
  'view:agenda': 'agenda',
  'view:rolling': 'rolling',
  'view:month': 'month',
  'view:year': 'year',
}

export function useDesktopHotkeys(opts: DesktopHotkeyHandlers) {
  // Keep the latest handlers without re-binding the window listener on every render.
  const latest = useRef(opts)
  useEffect(() => {
    latest.current = opts
  })
  const enabled = opts.enabled !== false

  useEffect(() => {
    if (!enabled) return
    function run(action: HotkeyAction) {
      const h = latest.current
      const view = VIEW_BY_ACTION[action]
      if (view) return h.onView(view)
      switch (action) {
        case 'palette':
          return h.onPalette?.()
        case 'create':
          return h.onCreate()
        case 'today':
          return h.onToday()
        case 'search':
          return h.onSearch()
        case 'jump':
          return h.onJump()
        case 'nextPeriod':
          return h.onStepPeriod(1)
        case 'prevPeriod':
          return h.onStepPeriod(-1)
        case 'nextEvent':
          return h.onStepEvent(1)
        case 'prevEvent':
          return h.onStepEvent(-1)
        case 'help':
          return h.onHelp()
        case 'undo':
          return h.onUndo()
        case 'redo':
          return h.onRedo()
      }
    }
    function onKey(e: KeyboardEvent) {
      const action = resolveHotkey(e, typingInField(e.target))
      if (!action) return
      // Ctrl/Cmd+K must work from anywhere; everything else is a plain key that should not fire while typing.
      if (action !== 'palette') e.preventDefault()
      run(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
