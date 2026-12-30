import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysWithEvents, localDayKey, miniMonthWeeks, monthRange, shiftMonth, weekdayLabels } from './miniMonth.ts'

test('the grid is six full weeks that start on the requested weekday', () => {
  const weeks = miniMonthWeeks(new Date(2027, 1, 10), new Date(2027, 1, 10), 1) // Feb 2027, Monday-first
  assert.equal(weeks.length, 6)
  assert.ok(weeks.every((w) => w.length === 7))
})

test('Feb 2027 starts on a Monday so the first cell is Feb 1 with Monday-first', () => {
  const weeks = miniMonthWeeks(new Date(2027, 1, 10), new Date(2027, 1, 10), 1)
  assert.equal(weeks[0][0].key, '2027-02-01')
  assert.equal(weeks[0][0].inMonth, true)
})

test('Sunday-first moves the leading days of the previous month into the first row', () => {
  const weeks = miniMonthWeeks(new Date(2027, 1, 10), new Date(2027, 1, 10), 0)
  assert.equal(weeks[0][0].key, '2027-01-31')
  assert.equal(weeks[0][0].inMonth, false)
  assert.equal(weeks[0][1].key, '2027-02-01')
})

test('exactly one cell is marked today, and out-of-month cells are flagged', () => {
  const weeks = miniMonthWeeks(new Date(2027, 1, 10), new Date(2027, 1, 10), 1)
  const flat = weeks.flat()
  assert.equal(flat.filter((d) => d.isToday).length, 1)
  assert.equal(flat.find((d) => d.isToday)?.key, '2027-02-10')
  assert.equal(flat.filter((d) => d.inMonth).length, 28)
})

test('days are keyed in local time, not UTC', () => {
  assert.equal(localDayKey(new Date(2027, 0, 5, 23, 59)), '2027-01-05')
})

test('daysWithEvents marks the start day of timed and all-day events', () => {
  const keys = daysWithEvents([
    { start: new Date(2027, 2, 3, 9, 0).toISOString(), allDay: false },
    { start: '2027-03-07', allDay: true },
    { start: 'not-a-date', allDay: false },
  ])
  assert.deepEqual([...keys].sort(), ['2027-03-03', '2027-03-07'])
})

test('shiftMonth clamps to the 1st so Jan 31 plus one month is Feb 1, not Mar 3', () => {
  const next = shiftMonth(new Date(2027, 0, 31), 1)
  assert.equal(localDayKey(next), '2027-02-01')
  assert.equal(localDayKey(shiftMonth(new Date(2027, 0, 31), -1)), '2026-12-01')
})

test('monthRange covers the anchor month only', () => {
  const { minMs, maxMs } = monthRange(new Date(2027, 1, 14))
  assert.equal(minMs, new Date(2027, 1, 1).getTime())
  assert.equal(maxMs, new Date(2027, 2, 1).getTime())
})

test('weekday labels are seven entries in grid order', () => {
  assert.equal(weekdayLabels(1, 'en-US').length, 7)
  assert.match(weekdayLabels(1, 'en-US')[0], /Mon/)
  assert.match(weekdayLabels(0, 'en-US')[0], /Sun/)
})
