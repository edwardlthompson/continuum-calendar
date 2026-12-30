import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertNetworkSyncAllowed, isNetworkSyncAllowed, OFFLINE_MODE_MESSAGE, setNetworkSyncAllowed } from './networkGate.ts'

describe('networkGate', () => {
  it('blocks requests while offline and allows them again when switched back on', () => {
    setNetworkSyncAllowed(false)
    assert.equal(isNetworkSyncAllowed(), false)
    assert.throws(() => assertNetworkSyncAllowed(), new RegExp(OFFLINE_MODE_MESSAGE.replace(/[.]/g, '\\.')))
    setNetworkSyncAllowed(true)
    assert.doesNotThrow(() => assertNetworkSyncAllowed())
  })
})
