import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { CalendarEvent } from '@continuum/shared'
import { agendaRows, dayKeyFromDate, dayRange, nextHour, quickAddEvent, quickAddEventForDay, todayRange } from './flyoutAgenda.ts'

const ev = (id: string, patch: Partial<CalendarEvent>): CalendarEvent => ({
  id,
  calendarId: 'local-default',
  title: id,
  start: '2026-12-29T10:00:00',
  end: '2026-12-29T11:00:00',
  ...patch,
})

describe('todayRange', () => {
  it('spans local midnight to the next midnight', () => {
    const now = new Date(2026, 11, 29, 15, 42)
    const { minMs, maxMs } = todayRange(now)
    assert.equal(minMs, new Date(2026, 11, 29, 0, 0).getTime())
    assert.equal(maxMs, new Date(2026, 11, 30, 0, 0).getTime())
  })
})

describe('agendaRows', () => {
  it('puts all-day rows first, then sorts by start, and labels times with the formatter', () => {
    const rows = agendaRows(
      [
        ev('late', { start: '2026-12-29T16:00' }),
        ev('early', { start: '2026-12-29T09:00:00' }),
        ev('holiday', { allDay: true, start: '2026-12-29', end: '2026-12-29' }),
      ],
      (d) => `t${d.getHours()}`,
    )
    assert.deepEqual(rows.map((r) => r.title), ['holiday', 'early', 'late'])
    assert.equal(rows[0]?.when, 'All day')
    assert.equal(rows[1]?.when, 't9')
  })

  it('uses a placeholder for untitled events and keeps the calendar in the id', () => {
    const [row] = agendaRows([ev('x', { title: '' })], () => '')
    assert.equal(row?.title, '(no title)')
    assert.equal(row?.id, 'local-default:x')
  })
})

describe('quickAddEvent', () => {
  it('starts at the next whole hour and runs one hour', () => {
    const e = quickAddEvent('  Call Sam  ', new Date(2026, 11, 29, 14, 20), 'q1')
    assert.ok(e)
    assert.equal(e.title, 'Call Sam')
    assert.equal(e.start, '2026-12-29T15:00')
    assert.equal(e.end, '2026-12-29T16:00')
    assert.equal(e.source, 'local')
    assert.equal(e.calendarId, 'local-default')
  })

  it('returns null for a blank title', () => {
    assert.equal(quickAddEvent('   ', new Date(), 'q2'), null)
  })

  it('rolls over midnight cleanly', () => {
    assert.equal(nextHour(new Date(2026, 11, 29, 23, 59)).getDate(), 30)
  })
})

describe('dayRange and quickAddEventForDay', () => {
  it('computes local midnight bounds for an explicit day key', () => {
    const { minMs, maxMs } = dayRange('2027-01-15')
    assert.equal(minMs, new Date(2027, 0, 15, 0, 0).getTime())
    assert.equal(maxMs, new Date(2027, 0, 16, 0, 0).getTime())
  })

  it('uses 09:00-10:00 when quick-adding onto a non-today selected day', () => {
    const now = new Date(2026, 11, 29, 14, 20)
    assert.equal(dayKeyFromDate(now), '2026-12-29')
    const other = quickAddEventForDay('Review', '2027-01-03', now, 'q3')
    assert.ok(other)
    assert.equal(other.start, '2027-01-03T09:00')
    assert.equal(other.end, '2027-01-03T10:00')
    const same = quickAddEventForDay('Review', '2026-12-29', now, 'q4')
    assert.ok(same)
    assert.equal(same.start, '2026-12-29T15:00')
  })
})
