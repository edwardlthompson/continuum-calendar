import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseQuickAdd } from './quickAdd.ts'

// Wednesday 2026-03-04 at noon (local).
const NOW = new Date(2026, 2, 4, 12, 0)

test('parses title, tomorrow, time range, location and tags from one line', () => {
  const r = parseQuickAdd('Dentist tomorrow 3pm-4pm @Clinic #health', NOW)
  assert.equal(r.title, 'Dentist')
  assert.equal(r.date, '2026-03-05')
  assert.equal(r.startTime, '15:00')
  assert.equal(r.endTime, '16:00')
  assert.equal(r.location, 'Clinic')
  assert.deepEqual(r.tags, ['health'])
})

test('a single time defaults to a one-hour block', () => {
  const r = parseQuickAdd('Standup 9:30', NOW)
  assert.equal(r.startTime, '09:30')
  assert.equal(r.endTime, '10:30')
})

test('bare title keeps no date or time', () => {
  const r = parseQuickAdd('Buy milk', NOW)
  assert.equal(r.title, 'Buy milk')
  assert.equal(r.date, undefined)
  assert.equal(r.startTime, undefined)
  assert.deepEqual(r.tags, [])
})

test('weekday resolves to the next occurrence, including today', () => {
  assert.equal(parseQuickAdd('Gym wed', NOW).date, '2026-03-04')
  assert.equal(parseQuickAdd('Gym fri', NOW).date, '2026-03-06')
  assert.equal(parseQuickAdd('Gym next mon', NOW).date, '2026-03-09')
})

test('month-day and numeric dates', () => {
  assert.equal(parseQuickAdd('Launch Mar 12th', NOW).date, '2026-03-12')
  assert.equal(parseQuickAdd('Launch 4/20', NOW).date, '2026-04-20')
  assert.equal(parseQuickAdd('Launch 2027-01-02', NOW).date, '2027-01-02')
  assert.equal(parseQuickAdd('Party Jan 5', NOW).date, '2027-01-05')
})

test('24h range and meridiem inheritance', () => {
  const r = parseQuickAdd('Call 9-10am', NOW)
  assert.equal(r.startTime, '09:00')
  assert.equal(r.endTime, '10:00')
  assert.equal(parseQuickAdd('Lunch 13:00-14:15', NOW).endTime, '14:15')
})

test('quoted multi-word location and tag normalisation', () => {
  const r = parseQuickAdd('Review @"Room 4B" #Work #work', NOW)
  assert.equal(r.location, 'Room 4B')
  assert.deepEqual(r.tags, ['work'])
  assert.equal(r.title, 'Review')
})

test('invalid clock values are left in the title instead of becoming times', () => {
  const r = parseQuickAdd('Pay rent 25:99', NOW)
  assert.equal(r.startTime, undefined)
})
