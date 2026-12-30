import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRrule } from './rruleParse.ts'
import { expandRruleDays, toYmd, type CalDay } from './rruleOccurrences.ts'

const day = (y: number, mo: number, d: number): CalDay => ({ y, mo0: mo - 1, d })
const ymd = (y: number, mo: number, d: number) => y * 10000 + mo * 100 + d
const expand = (start: CalDay, rrule: string, cap: number) => {
  const rule = parseRrule([rrule])
  assert.ok(rule, `parses ${rrule}`)
  return expandRruleDays(start, rule, cap)
}

test('parseRrule reads FREQ, INTERVAL, COUNT, UNTIL, BYDAY ordinals and WKST', () => {
  const r = parseRrule(['RRULE:FREQ=MONTHLY;INTERVAL=3;COUNT=5;UNTIL=20270101T000000Z;BYDAY=-1FR,2MO;BYSETPOS=1'])
  assert.ok(r)
  assert.equal(r.freq, 'MONTHLY')
  assert.equal(r.interval, 3)
  assert.equal(r.count, 5)
  assert.equal(r.until, '2027-01-01')
  assert.deepEqual(r.byDay, [{ ord: -1, dow: 5 }, { ord: 2, dow: 1 }])
  assert.deepEqual(r.bySetPos, [1])
  assert.equal(r.wkst, 1)
})

test('parseRrule rejects missing or unknown FREQ and clamps bad INTERVAL', () => {
  assert.equal(parseRrule(['RRULE:INTERVAL=2']), null)
  assert.equal(parseRrule(['RRULE:FREQ=HOURLY']), null)
  assert.equal(parseRrule(undefined), null)
  assert.equal(parseRrule(['RRULE:FREQ=DAILY;INTERVAL=0'])?.interval, 1)
})

test('DAILY with COUNT stops after exactly COUNT occurrences from DTSTART', () => {
  const days = expand(day(2026, 3, 2), 'RRULE:FREQ=DAILY;COUNT=3', ymd(2030, 1, 1))
  assert.deepEqual(days, [ymd(2026, 3, 2), ymd(2026, 3, 3), ymd(2026, 3, 4)])
})

test('WEEKLY INTERVAL=2 with BYDAY=MO,WE hits alternate weeks on both weekdays', () => {
  // 2026-03-02 is a Monday.
  const days = expand(day(2026, 3, 2), 'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE', ymd(2026, 3, 20))
  assert.deepEqual(days, [ymd(2026, 3, 2), ymd(2026, 3, 4), ymd(2026, 3, 16), ymd(2026, 3, 18)])
})

test('MONTHLY BYSETPOS=-1 BYDAY=FR picks the last Friday of each month', () => {
  const days = expand(day(2026, 1, 1), 'RRULE:FREQ=MONTHLY;BYDAY=FR;BYSETPOS=-1', ymd(2026, 4, 30))
  assert.deepEqual(days, [ymd(2026, 1, 30), ymd(2026, 2, 27), ymd(2026, 3, 27), ymd(2026, 4, 24)])
})

test('MONTHLY BYDAY=2TU picks the second Tuesday', () => {
  const days = expand(day(2026, 3, 1), 'RRULE:FREQ=MONTHLY;BYDAY=2TU', ymd(2026, 5, 31))
  assert.deepEqual(days, [ymd(2026, 3, 10), ymd(2026, 4, 14), ymd(2026, 5, 12)])
})

test('MONTHLY on the 31st skips months without a 31st (RFC 5545) instead of overflowing', () => {
  const days = expand(day(2026, 1, 31), 'RRULE:FREQ=MONTHLY', ymd(2026, 5, 31))
  assert.deepEqual(days, [ymd(2026, 1, 31), ymd(2026, 3, 31), ymd(2026, 5, 31)])
})

test('MONTHLY BYMONTHDAY=-1 is the last day of each month', () => {
  const days = expand(day(2026, 1, 15), 'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1', ymd(2026, 3, 31))
  assert.deepEqual(days, [ymd(2026, 1, 31), ymd(2026, 2, 28), ymd(2026, 3, 31)])
})

test('YEARLY with COUNT and INTERVAL=2 counts years correctly', () => {
  const days = expand(day(2024, 6, 10), 'RRULE:FREQ=YEARLY;INTERVAL=2;COUNT=3', ymd(2040, 1, 1))
  assert.deepEqual(days, [ymd(2024, 6, 10), ymd(2026, 6, 10), ymd(2028, 6, 10)])
})

test('UNTIL is inclusive and bounds the series before the window cap', () => {
  const days = expand(day(2026, 3, 1), 'RRULE:FREQ=DAILY;UNTIL=20260303', ymd(2030, 1, 1))
  assert.deepEqual(days, [ymd(2026, 3, 1), ymd(2026, 3, 2), ymd(2026, 3, 3)])
})

test('occurrences before DTSTART are never emitted, even when BYSETPOS would select them', () => {
  // Start on the 3rd Friday; the 1st Friday of that month is before DTSTART and must be dropped.
  const days = expand(day(2026, 3, 20), 'RRULE:FREQ=MONTHLY;BYDAY=FR;BYSETPOS=1', ymd(2026, 5, 31))
  assert.deepEqual(days, [ymd(2026, 4, 3), ymd(2026, 5, 1)])
})

test('toYmd encodes calendar days as YYYYMMDD', () => {
  assert.equal(toYmd(day(2026, 3, 9)), 20260309)
})
