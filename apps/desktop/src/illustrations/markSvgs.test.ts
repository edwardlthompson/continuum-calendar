import assert from 'node:assert/strict'
import { test } from 'node:test'
import { OPEN_MARK_SVG, SPLASH_MARK_SVG } from './markSvgs.ts'

test('Open and splash marks export without external URLs', () => {
  assert.match(OPEN_MARK_SVG, /<svg/)
  assert.match(SPLASH_MARK_SVG, /<svg/)
  // Strip the required xmlns namespace before checking for other URLs
  const stripNs = (s: string) => s.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')
  assert.doesNotMatch(stripNs(OPEN_MARK_SVG), /https?:\/\//)
  assert.doesNotMatch(stripNs(SPLASH_MARK_SVG), /https?:\/\//)
})
