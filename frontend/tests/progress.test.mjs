import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quizProgress } from '../src/lib/progress.js'

test('starts at 0% before the first answer', () => {
  assert.equal(quizProgress(0, 10, false), 0)
})

test('counts the current question once it is revealed', () => {
  assert.equal(quizProgress(0, 10, true), 10)
  assert.equal(quizProgress(4, 10, false), 40)
  assert.equal(quizProgress(4, 10, true), 50)
})

test('reaches exactly 100% when the last answer is revealed', () => {
  for (const total of [1, 3, 7, 10, 20]) {
    assert.equal(quizProgress(total - 1, total, true), 100)
    assert.ok(quizProgress(total - 1, total, false) < 100)
  }
})

test('never exceeds 100% and handles an empty quiz', () => {
  assert.equal(quizProgress(10, 10, true), 100)
  assert.equal(quizProgress(0, 0, false), 0)
})
