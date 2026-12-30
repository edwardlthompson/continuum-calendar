import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  AGENDA_LOAD_STEP_DAYS,
  AGENDA_MAX_EXTRA_DAYS,
  nextExtraDays,
  shouldExtendAgenda,
} from './agendaWindow.ts'

test('extends when within the threshold of the bottom', () => {
  // 1000px content, 400px viewport, scrolled to 500 → 100px from the bottom.
  assert.equal(shouldExtendAgenda(500, 400, 1000), true)
})

test('does not extend while far from the bottom', () => {
  assert.equal(shouldExtendAgenda(0, 400, 1000), false)
})

test('does not extend for an empty or unmeasured list', () => {
  assert.equal(shouldExtendAgenda(0, 0, 0), false)
  assert.equal(shouldExtendAgenda(0, 400, 0), false)
})

test('threshold is configurable', () => {
  assert.equal(shouldExtendAgenda(0, 400, 1000, 700), true)
  assert.equal(shouldExtendAgenda(0, 400, 1000, 100), false)
})

test('nextExtraDays adds one step and stops at the cap', () => {
  assert.equal(nextExtraDays(0), AGENDA_LOAD_STEP_DAYS)
  assert.equal(nextExtraDays(AGENDA_LOAD_STEP_DAYS), AGENDA_LOAD_STEP_DAYS * 2)
  assert.equal(nextExtraDays(AGENDA_MAX_EXTRA_DAYS), AGENDA_MAX_EXTRA_DAYS)
  assert.equal(nextExtraDays(AGENDA_MAX_EXTRA_DAYS - 1), AGENDA_MAX_EXTRA_DAYS)
})

test('nextExtraDays treats negative input as zero', () => {
  assert.equal(nextExtraDays(-5), AGENDA_LOAD_STEP_DAYS)
})
