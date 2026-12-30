import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MAX_EXTRA_TIME_ZONES,
  isKnownTimeZone,
  normalizeExtraTimeZones,
  parseExtraTimeZoneInput,
  rulerZoneList,
} from './extraTimeZones.ts'

test('known IANA zones pass; junk does not', () => {
  assert.equal(isKnownTimeZone('Europe/Paris'), true)
  assert.equal(isKnownTimeZone('Not/A_Zone'), false)
  assert.equal(isKnownTimeZone(''), false)
})

test('normalize keeps order, drops duplicates, home zone, unknown and non-strings', () => {
  const out = normalizeExtraTimeZones(
    ['Europe/Paris', 'Europe/Paris', 'Mars/Olympus', 42, ' Asia/Tokyo ', 'America/New_York'],
    'America/New_York',
  )
  assert.deepEqual(out, ['Europe/Paris', 'Asia/Tokyo'])
})

test('normalize caps the list and rejects non-arrays', () => {
  const many = ['UTC', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Sydney']
  assert.equal(normalizeExtraTimeZones(many).length, MAX_EXTRA_TIME_ZONES)
  assert.deepEqual(normalizeExtraTimeZones('Europe/Paris'), [])
  assert.deepEqual(normalizeExtraTimeZones(undefined), [])
})

test('parse splits on commas and new lines and reports rejected names', () => {
  const { zones, rejected } = parseExtraTimeZoneInput('Europe/Paris, Bogus/City\nAsia/Tokyo')
  assert.deepEqual(zones, ['Europe/Paris', 'Asia/Tokyo'])
  assert.deepEqual(rejected, ['Bogus/City'])
})

test('ruler list puts the temp zone first and drops home, local and duplicates', () => {
  assert.deepEqual(
    rulerZoneList('Europe/Paris', 'Asia/Tokyo', ['Asia/Tokyo', 'America/New_York', 'Europe/Paris']),
    ['Asia/Tokyo', 'America/New_York'],
  )
  assert.deepEqual(rulerZoneList('UTC', 'local', ['Asia/Tokyo']), ['Asia/Tokyo'])
  assert.deepEqual(rulerZoneList('UTC', 'local', []), [])
})
