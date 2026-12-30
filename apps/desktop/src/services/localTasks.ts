// Local to-do store for the task tray (VTODO-style items kept on this device). Pure: runs under node --test.

export interface LocalTask {
  id: string
  title: string
  createdAt: number
}

export const LOCAL_TASKS_KEY = 'continuum.localTasks'
export const LOCAL_TASK_TITLE_MAX = 200

/** Drop malformed stored entries rather than failing the whole tray. */
export function parseLocalTasks(raw: string | null): LocalTask[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const out: LocalTask[] = []
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const { id, title, createdAt } = item as Record<string, unknown>
    if (typeof id !== 'string' || !id) continue
    if (typeof title !== 'string' || !title.trim()) continue
    if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) continue
    out.push({ id, title: title.slice(0, LOCAL_TASK_TITLE_MAX), createdAt })
  }
  return out
}

/** Append a task. Blank titles are ignored; the list is returned unchanged in that case. */
export function addLocalTask(tasks: LocalTask[], title: string, id: string, now: number): LocalTask[] {
  const clean = title.trim().slice(0, LOCAL_TASK_TITLE_MAX)
  if (!clean || !id) return tasks
  return [...tasks, { id, title: clean, createdAt: now }]
}

export function removeLocalTask(tasks: LocalTask[], id: string): LocalTask[] {
  return tasks.filter((t) => t.id !== id)
}

export function loadLocalTasks(): LocalTask[] {
  try {
    return parseLocalTasks(localStorage.getItem(LOCAL_TASKS_KEY))
  } catch {
    return []
  }
}

export function saveLocalTasks(tasks: LocalTask[]): void {
  try {
    localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(tasks))
  } catch {
    // Storage full or disabled: the tray keeps working for this session.
  }
}
