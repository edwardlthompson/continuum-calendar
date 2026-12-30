import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addLocalTask,
  LOCAL_TASK_TITLE_MAX,
  parseLocalTasks,
  removeLocalTask,
} from './localTasks.ts'

test('parseLocalTasks returns an empty list for missing or corrupt storage', () => {
  assert.deepEqual(parseLocalTasks(null), [])
  assert.deepEqual(parseLocalTasks('not json'), [])
  assert.deepEqual(parseLocalTasks('{"id":"a"}'), [])
})

test('parseLocalTasks keeps valid entries and drops malformed ones', () => {
  const raw = JSON.stringify([
    { id: 'a', title: 'Write report', createdAt: 1 },
    { id: '', title: 'no id', createdAt: 2 },
    { id: 'b', title: '   ', createdAt: 3 },
    { id: 'c', title: 'no time', createdAt: 'x' },
    null,
  ])
  assert.deepEqual(parseLocalTasks(raw), [{ id: 'a', title: 'Write report', createdAt: 1 }])
})

test('addLocalTask trims the title and appends', () => {
  const list = addLocalTask([], '  Pay invoice  ', 'id-1', 100)
  assert.deepEqual(list, [{ id: 'id-1', title: 'Pay invoice', createdAt: 100 }])
})

test('addLocalTask ignores blank titles and missing ids', () => {
  const base = addLocalTask([], 'Keep', 'id-1', 1)
  assert.equal(addLocalTask(base, '   ', 'id-2', 2), base)
  assert.equal(addLocalTask(base, 'Other', '', 2), base)
})

test('addLocalTask caps very long titles', () => {
  const list = addLocalTask([], 'x'.repeat(500), 'id-1', 1)
  assert.equal(list[0].title.length, LOCAL_TASK_TITLE_MAX)
})

test('removeLocalTask drops only the matching id', () => {
  let list = addLocalTask([], 'One', 'a', 1)
  list = addLocalTask(list, 'Two', 'b', 2)
  assert.deepEqual(removeLocalTask(list, 'a').map((t) => t.id), ['b'])
  assert.equal(removeLocalTask(list, 'missing').length, 2)
})
