import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultContinuumSettings } from './settings.ts'
import { networkSyncAllowed } from './settings.ts'

test('offline-only is off by default so existing users keep sync', () => {
  assert.equal(defaultContinuumSettings().offlineOnly, false)
  assert.equal(networkSyncAllowed(defaultContinuumSettings()), true)
})

test('offline-only blocks network sync and missing values count as allowed', () => {
  assert.equal(networkSyncAllowed({ offlineOnly: true }), false)
  assert.equal(networkSyncAllowed({}), true)
})
