import assert from 'node:assert/strict'
import { test } from 'node:test'
import { timeZoneRuler, zoneOffsetMinutes } from './timeZoneRuler.ts'

test('zone offsets are read for a fixed instant', () => {
  const winter = Date.UTC(2026, 0, 15, 12)
  assert.equal(zoneOffsetMinutes('UTC', winter), 0)
  assert.equal(zoneOffsetMinutes('America/New_York', winter), -300)
  assert.equal(zoneOffsetMinutes('Asia/Kolkata', winter), 330)
  assert.equal(zoneOffsetMinutes('Not/A_Zone', winter), null)
})

test('home UTC vs New York in January: 05:00 home is midnight there, and the early hours fall on the previous day', () => {
  const rows = timeZoneRuler('UTC', 'America/New_York', '2026-01-15')!
  assert.equal(rows.length, 24)
  assert.deepEqual(rows[5], { homeHour: 5, otherHour: 0, dayShift: 0 })
  assert.deepEqual(rows[0], { homeHour: 0, otherHour: 19, dayShift: -1 })
  assert.deepEqual(rows[23], { homeHour: 23, otherHour: 18, dayShift: 0 })
})

test('a zone ahead of home moves into the next day late in the home day', () => {
  const rows = timeZoneRuler('UTC', 'Asia/Kolkata', '2026-01-15')!
  // 05:30 IST offset: home 18:00 UTC is 23:30 IST (same day); home 19:00 UTC is 00:30 next day.
  assert.equal(rows[18]!.dayShift, 0)
  assert.equal(rows[19]!.dayShift, 1)
  assert.equal(rows[19]!.otherHour, 0)
})

test('an unknown zone yields null instead of throwing', () => {
  assert.equal(timeZoneRuler('UTC', 'Nope/Zone', '2026-01-15'), null)
  assert.equal(timeZoneRuler('UTC', 'UTC', 'bad-date'), null)
})
