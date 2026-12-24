import assert from 'node:assert/strict'
import { test } from 'node:test'
import { updateStatusMessage } from './updateStatusMessage.ts'

test('available result names the new version', () => {
  assert.equal(
    updateStatusMessage({ status: 'available', version: '1.2.0', body: '' }),
    'Update 1.2.0 is available.',
  )
})

test('up-to-date result says the app is current', () => {
  assert.equal(
    updateStatusMessage({ status: 'up-to-date' }),
    "You're on the latest version.",
  )
})

test('unexpected or malformed results do not claim success', () => {
  const unexpected = 'Update check returned an unexpected response.'
  assert.equal(updateStatusMessage(null), unexpected)
  assert.equal(updateStatusMessage('ok'), unexpected)
  assert.equal(updateStatusMessage({ status: 'available' }), unexpected)
  assert.equal(updateStatusMessage({ status: 'mystery' }), unexpected)
})
