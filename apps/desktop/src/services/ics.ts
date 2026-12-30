import { isBirthdayCalendarLabel, type CalendarEvent, type CalendarSource } from '@continuum/shared'
import { alarmLinesForReminders, buildIcsEvents } from './icsParse'

function formatIcsDate(iso: string, allDay?: boolean): string {
  if (allDay) return iso.slice(0, 10).replace(/-/g, '')
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

export function eventsToIcs(events: CalendarEvent[], calName = 'Continuum'): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Continuum Calendar//EN',
    `X-WR-CALNAME:${calName}`,
  ]
  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${ev.id}@continuum`)
    lines.push(`SUMMARY:${(ev.title || '').replace(/\n/g, ' ')}`)
    if (ev.description) lines.push(`DESCRIPTION:${ev.description.replace(/\n/g, '\\n')}`)
    if (ev.location) lines.push(`LOCATION:${ev.location}`)
    for (const rule of ev.recurrence ?? []) {
      lines.push(rule.startsWith('RRULE:') ? rule : `RRULE:${rule}`)
    }
    if (ev.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(ev.start, true)}`)
      lines.push(`DTEND;VALUE=DATE:${formatIcsDate(ev.end, true)}`)
    } else {
      lines.push(`DTSTART:${formatIcsDate(ev.start)}`)
      lines.push(`DTEND:${formatIcsDate(ev.end)}`)
    }
    lines.push(...alarmLinesForReminders(ev.reminders))
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function parseIcs(
  ics: string,
  calendarId = 'ics-import',
  opts?: { source?: CalendarSource; readOnly?: boolean },
): CalendarEvent[] {
  return buildIcsEvents(ics, {
    calendarId,
    source: opts?.source ?? 'ics_import',
    readOnly: opts?.readOnly ?? true,
    isBirthdayLabel: isBirthdayCalendarLabel,
  }) as CalendarEvent[]
}

export async function downloadIcsFile(events: CalendarEvent[], filename = 'continuum-export.ics') {
  const blob = new Blob([eventsToIcs(events)], { type: 'text/calendar' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
