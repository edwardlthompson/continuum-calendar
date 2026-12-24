import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planUpdateAction, shouldShowUpdatePrompt } from './updateActions.ts'
import { markUpdateChecked } from './updatePrefs.ts'

test('Later defers the prompt without dismissing the version', () => {
  assert.deepEqual(planUpdateAction('later', '1.2.0', 5000), {
    checkedAt: 5000,
    dismissVersion: null,
    invokeDismiss: false,
    openUrl: false,
  })
})

test('Ignore dismisses exactly that version and tells the backend', () => {
  assert.deepEqual(planUpdateAction('ignore', '1.2.0', 5000), {
    checkedAt: 5000,
    dismissVersion: '1.2.0',
    invokeDismiss: true,
    openUrl: false,
  })
})

test('Install records the check and opens the release URL without dismissing', () => {
  assert.deepEqual(planUpdateAction('install', '1.2.0', 5000), {
    checkedAt: 5000,
    dismissVersion: null,
    invokeDismiss: false,
    openUrl: true,
  })
})

test('Later and Ignore differ: only Ignore persists a dismissed version', () => {
  const later = planUpdateAction('later', '2.0.0', 1)
  const ignore = planUpdateAction('ignore', '2.0.0', 1)
  assert.equal(later.dismissVersion, null)
  assert.equal(ignore.dismissVersion, '2.0.0')
})

// New tests for visibility logic
const MS_DAY = 24 * 60 * 60 * 1000

test('shouldShowUpdatePrompt: shows prompt if no previous check', () => {
  assert.equal(shouldShowUpdatePrompt('1.0.0', '1.1.0', 0, null, Date.now()), true)
})

test('shouldShowUpdatePrompt: hides prompt if checked within last 24h', () => {
  const now = Date.now()
  const checkedRecently = now - (MS_DAY / 2)
  assert.equal(shouldShowUpdatePrompt('1.0.0', '1.1.0', checkedRecently, null, now), false)
})

test('shouldShowUpdatePrompt: shows prompt if checked more than 24h ago', () => {
  const now = Date.now()
  const checkedLongAgo = now - (MS_DAY * 2)
  assert.equal(shouldShowUpdatePrompt('1.0.0', '1.1.0', checkedLongAgo, null, now), true)
})

test('shouldShowUpdatePrompt: hides prompt if this version was ignored', () => {
  const now = Date.now()
  const checkedLongAgo = now - (MS_DAY * 2)
  assert.equal(shouldShowUpdatePrompt('1.0.0', '1.1.0', checkedLongAgo, '1.1.0', now), false)
})

test('shouldShowUpdatePrompt: shows prompt if a different version was ignored', () => {
  const now = Date.now()
  const checkedLongAgo = now - (MS_DAY * 2)
  assert.equal(shouldShowUpdatePrompt('1.0.0', '1.1.0', checkedLongAgo, '1.0.5', now), true)
})

/**
 * Requirement: Row 4 - Install now path makes no file writes except to the settings store.
 * The test records every localStorage key that the real planUpdateAction and markUpdateChecked calls write.
 */
test('Install now path makes no file writes except to the settings store', () => {
  const originalLocalStorage = globalThis.localStorage
  const recordedKeys: string[] = []
  
  const mockLocalStorage = {
    getItem: (key: string) => {
      return originalLocalStorage ? originalLocalStorage.getItem(key) : null
    },
    removeItem: (key: string) => {
      if (originalLocalStorage) originalLocalStorage.removeItem(key)
    },
    setItem: (key: string, value: string) => {
      recordedKeys.push(key)
      if (originalLocalStorage) originalLocalStorage.setItem(key, value)
    },
  }
  
  globalThis.localStorage = mockLocalStorage as any

  try {
    const version = '1.2.0'
    const now = Date.now()
    const plan = planUpdateAction('install', version, now)
    
    // makes the same call App.tsx makes
    markUpdateChecked(plan.checkedAt, plan.dismissVersion)
    
    assert.deepEqual(recordedKeys, ['continuum.update.lastCheckAt'])
    assert.equal(plan.invokeDismiss, false)
    assert.equal(plan.openUrl, true)
  } finally {
    globalThis.localStorage = originalLocalStorage
  }
})

