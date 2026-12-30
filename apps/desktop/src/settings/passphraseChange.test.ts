import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passphraseCanChange } from './passphraseChange.ts'

test('a new passphrase needs 12 characters and a matching confirmation', () => {
  assert.equal(passphraseCanChange('correct horse 1', 'correct horse 1'), true)
  assert.equal(passphraseCanChange('short', 'short'), false)
  assert.equal(passphraseCanChange('correct horse 1', 'correct horse 2'), false)
  assert.equal(passphraseCanChange('', ''), false)
})
