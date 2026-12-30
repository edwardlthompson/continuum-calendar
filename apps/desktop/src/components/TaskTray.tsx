import { useEffect, useRef, useState } from 'react'
import { Draggable } from '@fullcalendar/interaction'
import type { CalendarEvent } from '@continuum/shared'
import { TASK_BLOCK_MINUTES } from '../services/taskTimeBlock'
import {
  addLocalTask,
  loadLocalTasks,
  removeLocalTask,
  saveLocalTasks,
  type LocalTask,
} from '../services/localTasks'

/** Prefix on local task chip ids, so they never collide with Google Tasks ids. */
const LOCAL_PREFIX = 'local:'

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/**
 * Open tasks as draggable chips: Google Tasks (synced) plus local to-dos kept on this device.
 * Dropping a chip on the week grid opens the event editor, pre-filled with the title and a time
 * block (`create: false`: nothing is added until saved).
 */
export function TaskTray({ tasks }: { tasks: CalendarEvent[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [local, setLocal] = useState<LocalTask[]>(() => loadLocalTasks())
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!ref.current) return
    const draggable = new Draggable(ref.current, {
      itemSelector: '[data-task-id]',
      eventData: (el) => ({
        title: (el as HTMLElement).dataset.taskTitle ?? 'Task',
        duration: `00:${String(TASK_BLOCK_MINUTES).padStart(2, '0')}`,
        create: false,
      }),
    })
    return () => draggable.destroy()
  }, [])

  const update = (next: LocalTask[]) => {
    setLocal(next)
    saveLocalTasks(next)
  }

  return (
    <div className="flex max-h-16 flex-wrap items-center gap-1 overflow-y-auto text-xs" ref={ref} data-testid="task-tray">
      <span className="self-center font-medium">Tasks:</span>
      {tasks.map((t) => (
        <span
          key={t.id}
          data-task-id={t.id}
          data-task-title={t.title}
          className="cursor-grab rounded border border-[var(--cc-border)] px-2 py-0.5"
        >
          {t.title}
        </span>
      ))}
      {local.map((t) => (
        <span
          key={t.id}
          data-task-id={`${LOCAL_PREFIX}${t.id}`}
          data-task-title={t.title}
          className="flex cursor-grab items-center gap-1 rounded border border-dashed border-[var(--cc-border)] px-2 py-0.5"
        >
          {t.title}
          <button
            type="button"
            aria-label={`Remove task ${t.title}`}
            className="px-0.5 leading-none opacity-70 hover:opacity-100"
            onClick={() => update(removeLocalTask(local, t.id))}
          >
            ×
          </button>
        </span>
      ))}
      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault()
          const next = addLocalTask(local, draft, newId(), Date.now())
          if (next !== local) update(next)
          setDraft('')
        }}
      >
        <input
          aria-label="New local task"
          placeholder="Add task"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-28 rounded border border-[var(--cc-border)] bg-transparent px-1 py-0.5"
        />
      </form>
    </div>
  )
}
