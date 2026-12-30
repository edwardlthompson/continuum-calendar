// Time-block range for a task dropped on the week grid. Pure: runs under node --test.
export const TASK_BLOCK_MINUTES = 30
export const ALL_DAY_BLOCK_HOUR = 9

export interface TaskBlockRange {
  start: Date
  end: Date
}

/**
 * A timed drop keeps the slot it landed on. A drop on the all-day row or in month view has no
 * time of day, so it starts at 09:00 that day.
 */
export function taskBlockRange(dropped: Date, allDay: boolean, minutes = TASK_BLOCK_MINUTES): TaskBlockRange {
  const start = new Date(dropped)
  if (allDay) start.setHours(ALL_DAY_BLOCK_HOUR, 0, 0, 0)
  return { start, end: new Date(start.getTime() + minutes * 60_000) }
}
