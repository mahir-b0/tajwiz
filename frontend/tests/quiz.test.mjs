import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildQuiz } from '../src/lib/quiz.js'

// mulberry32: small seeded PRNG so results are reproducible
function seeded(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const make = (topic, n) => Array.from({ length: n }, (_, i) => ({
  id: `${topic}${i}`, topic, options: ['a', 'b', 'c', 'd'], answer: 'a',
}))
// Same sizes as the real bank: 30 / 30 / 7
const bank = { noon_sakinah: make('noon_sakinah', 30), qalqalah: make('qalqalah', 30), waqf: make('waqf', 7) }
const split = (quiz) => quiz.reduce((m, q) => ({ ...m, [q.topic]: (m[q.topic] ?? 0) + 1 }), {})

test('10 questions from two topics split 5/5 for every seed', () => {
  for (let s = 1; s <= 500; s++) {
    assert.deepEqual(split(buildQuiz(bank, ['noon_sakinah', 'qalqalah'], 10, seeded(s))), { noon_sakinah: 5, qalqalah: 5 })
  }
})

test('10 from three topics splits 4/3/3 (extra slot rotates between topics)', () => {
  const gotExtra = new Set()
  for (let s = 1; s <= 500; s++) {
    const sp = split(buildQuiz(bank, ['noon_sakinah', 'qalqalah', 'waqf'], 10, seeded(s)))
    assert.deepEqual(Object.values(sp).sort(), [3, 3, 4])
    gotExtra.add(Object.keys(sp).find(k => sp[k] === 4))
  }
  assert.equal(gotExtra.size, 3)
})

test('a small topic is exhausted and the others fill the rest', () => {
  assert.deepEqual(split(buildQuiz(bank, ['waqf', 'qalqalah'], 20, seeded(7))), { waqf: 7, qalqalah: 13 })
})

test('no duplicates, count capped at pool size, unknown topic ignored', () => {
  const q = buildQuiz(bank, ['waqf', 'nope'], 50, seeded(3))
  assert.equal(q.length, 7)
  assert.equal(new Set(q.map(x => x.id)).size, 7)
})

test('same seed gives the same quiz; options are a permutation', () => {
  const a = buildQuiz(bank, ['noon_sakinah', 'waqf'], 10, seeded(42))
  const b = buildQuiz(bank, ['noon_sakinah', 'waqf'], 10, seeded(42))
  assert.deepEqual(a, b)
  for (const q of a) assert.deepEqual([...q.options].sort(), ['a', 'b', 'c', 'd'])
})

test('does not mutate the bank', () => {
  const before = JSON.stringify(bank)
  buildQuiz(bank, ['noon_sakinah', 'qalqalah', 'waqf'], 20, seeded(9))
  assert.equal(JSON.stringify(bank), before)
})
