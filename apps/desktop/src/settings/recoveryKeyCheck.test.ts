import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkRecoveryKeyInput, recoveryKeyFingerprint } from './recoveryKeyCheck.ts'

const accept = async (s: string) => (s === 'GOOD' ? 'GOOD' : null)

test('blank input is empty, not invalid', async () => {
  assert.deepEqual(await checkRecoveryKeyInput('   ', accept), { status: 'empty' })
})

test('a key the validator accepts returns its normalised form', async () => {
  assert.deepEqual(await checkRecoveryKeyInput('GOOD', accept), { status: 'valid', key: 'GOOD' })
})

test('a key the validator rejects is invalid', async () => {
  assert.deepEqual(await checkRecoveryKeyInput('typo', accept), { status: 'invalid' })
})

test('fingerprint shows the first and last four characters', () => {
  assert.equal(recoveryKeyFingerprint('ABCD1234EFGH5678'), 'ABCD…5678')
})
