import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  alarmLinesForReminders,
  buildIcsEvents,
  parseIcsDateValue,
  parseIcsDurationSeconds,
  parseIcsProperty,
  unescapeIcsText,
  unfoldIcs,
  wallTimeInZoneToIso,
} from './icsParse.ts'

const opts = { calendarId: 'cal', source: 'ics_import', readOnly: true, isBirthdayLabel: () => false }
const wrap = (body: string) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', body, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')

describe('unfoldIcs', () => {
  it('joins CRLF and LF continuation lines, dropping the single leading space or tab', () => {
    const lines = unfoldIcs('DESCRIPTION:one long\r\n  wrapped\r\n\tmore\nSUMMARY:x')
    assert.deepEqual(lines, ['DESCRIPTION:one long wrappedmore', 'SUMMARY:x'])
  })
})

describe('parseIcsProperty', () => {
  it('reads name, parameters and value, keeping colons inside the value', () => {
    const p = parseIcsProperty('DTSTART;TZID=America/New_York:20260301T090000')
    assert.deepEqual(p, { name: 'DTSTART', params: { TZID: 'America/New_York' }, value: '20260301T090000' })
  })

  it('honours quoted parameter values containing colons', () => {
    const p = parseIcsProperty('ATTENDEE;CN="Doe: Jane";ROLE=REQ-PARTICIPANT:mailto:jane@example.com')
    assert.equal(p?.params.CN, 'Doe: Jane')
    assert.equal(p?.value, 'mailto:jane@example.com')
  })
})

describe('unescapeIcsText', () => {
  it('decodes TEXT escapes', () => {
    assert.equal(unescapeIcsText('a\\nb\\, c\\; d\\\\e'), 'a\nb, c; d\\e')
  })
})

describe('parseIcsDateValue', () => {
  it('parses all-day DATE values', () => {
    assert.deepEqual(parseIcsDateValue('20260305', { VALUE: 'DATE' }), {
      iso: '2026-03-05',
      allDay: true,
      dayKey: '2026-03-05',
    })
  })

  it('treats a trailing Z as UTC', () => {
    const v = parseIcsDateValue('20260301T140000Z')
    assert.equal(v?.iso, '2026-03-01T14:00:00.000Z')
    assert.equal(v?.allDay, false)
  })

  it('honours TZID instead of forcing UTC', () => {
    const v = parseIcsDateValue('20260301T090000', { TZID: 'America/New_York' })
    // 09:00 New York on 2026-03-01 (EST, UTC-5) is 14:00Z.
    assert.equal(v?.iso, '2026-03-01T14:00:00.000Z')
  })

  it('converts TZID wall time across a DST change', () => {
    // 2026-07-01 is EDT (UTC-4): 09:00 local is 13:00Z.
    assert.equal(wallTimeInZoneToIso(2026, 7, 1, 9, 0, 0, 'America/New_York'), '2026-07-01T13:00:00.000Z')
  })

  it('falls back to the viewer local clock for floating times', () => {
    const v = parseIcsDateValue('20260301T090000')
    assert.equal(v?.iso, new Date(2026, 2, 1, 9, 0, 0).toISOString())
  })

  it('returns null for unparseable values and unknown zones degrade to floating', () => {
    assert.equal(parseIcsDateValue('not-a-date'), null)
    const v = parseIcsDateValue('20260301T090000', { TZID: 'Mars/Olympus' })
    assert.equal(v?.iso, new Date(2026, 2, 1, 9, 0, 0).toISOString())
  })
})

describe('buildIcsEvents', () => {
  it('reads a folded DESCRIPTION in full and decodes escapes', () => {
    const ics = wrap('UID:u1\r\nSUMMARY:Planning\\, Q3\r\nDTSTART:20260301T090000Z\r\nDTEND:20260301T100000Z\r\nDESCRIPTION:Agenda:\\n1. intro\r\n  and budget\\; done')
    const [ev] = buildIcsEvents(ics, opts)
    assert.equal(ev.title, 'Planning, Q3')
    assert.equal(ev.description, 'Agenda:\n1. intro and budget; done')
  })

  it('keeps EXDATE values as exception day keys and RRULE as a recurrence', () => {
    const ics = wrap('UID:r1\r\nSUMMARY:Weekly\r\nDTSTART:20260302T093000Z\r\nDTEND:20260302T100000Z\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE:20260309T093000Z,20260316T093000Z')
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.recurrence, ['RRULE:FREQ=WEEKLY;COUNT=4'])
    assert.equal(ev.recurrenceExceptions?.length, 2)
    assert.ok(ev.recurrenceExceptions?.every(k => /^\d{4}-\d{2}-\d{2}$/.test(k)))
  })

  it('skips STATUS:CANCELLED events', () => {
    const ics = wrap('UID:c1\r\nSUMMARY:Gone\r\nSTATUS:CANCELLED\r\nDTSTART:20260301T090000Z\r\nDTEND:20260301T100000Z')
    assert.equal(buildIcsEvents(ics, opts).length, 0)
  })

  it('does not let a nested VALARM overwrite the event description or summary', () => {
    const ics = wrap('UID:a1\r\nSUMMARY:Real title\r\nDTSTART:20260301T090000Z\r\nDTEND:20260301T100000Z\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Reminder text\r\nSUMMARY:Alarm\r\nEND:VALARM')
    const [ev] = buildIcsEvents(ics, opts)
    assert.equal(ev.title, 'Real title')
    assert.equal(ev.description, undefined)
  })

  it('marks all-day events and gives a missing DTEND one day of span', () => {
    const ics = wrap('UID:d1\r\nSUMMARY:Holiday\r\nDTSTART;VALUE=DATE:20261225')
    const [ev] = buildIcsEvents(ics, opts)
    assert.equal(ev.allDay, true)
    assert.equal(ev.start, '2026-12-25')
    assert.equal(ev.end, '2026-12-26')
  })

  it('tags Google Birthdays calendars from X-WR-CALNAME', () => {
    const ics = 'X-WR-CALNAME:Birthdays\r\n' + wrap('UID:b1\r\nSUMMARY:Sam\r\nDTSTART;VALUE=DATE:20260401')
    const [ev] = buildIcsEvents(ics, { ...opts, isBirthdayLabel: label => label === 'Birthdays' })
    assert.equal(ev.eventType, 'birthday')
  })
})

describe('ATTENDEE and VTODO', () => {
  it('maps ATTENDEE to attendees with name and RSVP status', () => {
    const ics = wrap('UID:m1\r\nSUMMARY:Sync\r\nDTSTART:20260301T090000Z\r\nDTEND:20260301T100000Z\r\nATTENDEE;CN="Jane Doe";PARTSTAT=ACCEPTED:mailto:jane@example.com\r\nATTENDEE;PARTSTAT=NEEDS-ACTION:mailto:bad-entry')
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.attendees, [{ email: 'jane@example.com', displayName: 'Jane Doe', responseStatus: 'accepted' }])
  })

  it('imports a VTODO at its DUE time as a task and skips completed ones', () => {
    const ics = wrap('UID:t1\r\nSUMMARY:File taxes\r\nDUE:20260415T170000Z\r\nSTATUS:NEEDS-ACTION')
    const ics2 = ['BEGIN:VCALENDAR', 'BEGIN:VTODO', 'UID:t2', 'SUMMARY:Done', 'DUE:20260415T170000Z', 'STATUS:COMPLETED', 'END:VTODO', 'END:VCALENDAR'].join('\r\n')
    const tasks = buildIcsEvents(ics.replace('BEGIN:VEVENT', 'BEGIN:VTODO').replace('END:VEVENT', 'END:VTODO'), opts)
    assert.equal(tasks.length, 1)
    assert.equal(tasks[0].eventType, 'task')
    assert.equal(tasks[0].start, '2026-04-15T17:00:00.000Z')
    assert.equal(buildIcsEvents(ics2, opts).length, 0)
  })
})

describe('VALARM → reminders', () => {
  const alarm = (lines: string) => `BEGIN:VALARM\r\n${lines}\r\nEND:VALARM`
  const base = 'UID:r1\r\nSUMMARY:Standup\r\nDTSTART:20260301T090000Z\r\nDTEND:20260301T093000Z'

  it('maps relative START triggers to minutes before start with the matching method', () => {
    const ics = wrap(`${base}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:-PT15M')}\r\n${alarm('ACTION:EMAIL\r\nTRIGGER:-PT1H')}`)
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [
      { minutes: 15, method: 'popup' },
      { minutes: 60, method: 'email' },
    ])
  })

  it('understands day/hour/week durations and zero-offset triggers', () => {
    const ics = wrap(`${base}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:-P1DT2H')}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:PT0S')}`)
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [
      { minutes: 1560, method: 'popup' },
      { minutes: 0, method: 'popup' },
    ])
  })

  it('anchors RELATED=END triggers to the end time', () => {
    // The event runs 09:00-09:30. -PT40M relative to END fires at 08:50, i.e. 10 minutes before START.
    const ics = wrap(`${base}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER;RELATED=END:-PT40M')}`)
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [{ minutes: 10, method: 'popup' }])
  })

  it('maps absolute DATE-TIME triggers and drops alarms that fire after the start', () => {
    const ics = wrap(
      `${base}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER;VALUE=DATE-TIME:20260301T083000Z')}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:PT5M')}`,
    )
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [{ minutes: 30, method: 'popup' }])
  })

  it('drops unknown actions, malformed triggers, and duplicates; leaves reminders undefined when none are usable', () => {
    const ics = wrap(
      `${base}\r\n${alarm('ACTION:X-CUSTOM\r\nTRIGGER:-PT5M')}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:bogus')}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:-PT5M')}\r\n${alarm('ACTION:DISPLAY\r\nTRIGGER:-PT5M')}`,
    )
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [{ minutes: 5, method: 'popup' }])
    const none = buildIcsEvents(wrap(`${base}\r\n${alarm('ACTION:X-CUSTOM\r\nTRIGGER:bogus')}`), opts)[0]
    assert.equal(none.reminders, undefined)
  })

  it('keeps VALARM props out of the event and attaches alarms only to their own VEVENT', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT', 'UID:a', 'SUMMARY:A', 'DTSTART:20260301T090000Z', 'DTEND:20260301T100000Z',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', 'END:VALARM',
      'END:VEVENT',
      'BEGIN:VEVENT', 'UID:b', 'SUMMARY:B', 'DTSTART:20260302T090000Z', 'DTEND:20260302T100000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const [a, b] = buildIcsEvents(ics, opts)
    assert.deepEqual(a.reminders, [{ minutes: 10, method: 'popup' }])
    assert.equal(a.title, 'A')
    assert.equal(b.reminders, undefined)
  })
})

describe('parseIcsDurationSeconds', () => {
  it('parses signed and unsigned durations and rejects empty or malformed input', () => {
    assert.equal(parseIcsDurationSeconds('-PT15M'), -900)
    assert.equal(parseIcsDurationSeconds('+PT1H'), 3600)
    assert.equal(parseIcsDurationSeconds('P2W'), 1209600)
    assert.equal(parseIcsDurationSeconds('P'), null)
    assert.equal(parseIcsDurationSeconds('15 minutes'), null)
  })
})

describe('reminders → VALARM serializer', () => {
  it('emits DISPLAY for popups and AUDIO for alarms, and round-trips through the parser', () => {
    const lines = alarmLinesForReminders([
      { minutes: 15, method: 'popup' },
      { minutes: 0, method: 'alarm' },
    ])
    assert.deepEqual(lines, [
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', 'DESCRIPTION:Reminder', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:AUDIO', 'TRIGGER:-PT0M', 'END:VALARM',
    ])
    const ics = wrap(['UID:rt', 'SUMMARY:RT', 'DTSTART:20260301T090000Z', 'DTEND:20260301T100000Z', ...lines].join('\r\n'))
    const [ev] = buildIcsEvents(ics, opts)
    assert.deepEqual(ev.reminders, [
      { minutes: 15, method: 'popup' },
      { minutes: 0, method: 'alarm' },
    ])
  })

  it('skips negative or non-finite reminder minutes', () => {
    assert.deepEqual(alarmLinesForReminders([{ minutes: -5, method: 'popup' }, { minutes: Number.NaN, method: 'popup' }]), [])
    assert.deepEqual(alarmLinesForReminders(undefined), [])
  })
})
