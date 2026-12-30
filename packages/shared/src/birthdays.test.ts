import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isBirthdayCalendarEntry, isBirthdayCalendarLabel } from './birthdays.ts'

test('a calendar named Birthdays (or a localized name) is a birthday calendar', () => {
  assert.equal(isBirthdayCalendarLabel('Birthdays'), true)
  assert.equal(isBirthdayCalendarLabel('Geburtstage'), true)
  assert.equal(isBirthdayCalendarLabel('Work'), false)
})

test('contact address-book ids are birthday calendars; holiday packs are not', () => {
  assert.equal(isBirthdayCalendarLabel('c123@addressbook#group.v.calendar.google.com'), true)
  assert.equal(isBirthdayCalendarLabel('en.usa#holiday@group.v.calendar.google.com'), false)
})

test('isBirthdayCalendarEntry checks display name, id, and logical id', () => {
  assert.equal(isBirthdayCalendarEntry({ displayName: 'Birthdays' }), true)
  assert.equal(isBirthdayCalendarEntry({ logicalId: 'google:addressbook#group.calendar.google.com' }), true)
  assert.equal(isBirthdayCalendarEntry({ displayName: 'Personal', id: 'me@gmail.com' }), false)
})
