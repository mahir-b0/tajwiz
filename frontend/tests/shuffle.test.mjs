import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shuffle } from '../src/lib/shuffle.js'

test('shuffle keeps the same elements and does not mutate input', () => {
  const input = ['a', 'b', 'c', 'd']
  const out = shuffle(input)
  assert.deepEqual(input, ['a', 'b', 'c', 'd'])
  assert.deepEqual([...out].sort(), ['a', 'b', 'c', 'd'])
})

test('100k shuffles of 4 options: every option lands in every position ~25%', () => {
  const N = 100_000
  const opts = ['A', 'B', 'C', 'D']
  const counts = Object.fromEntries(opts.map(o => [o, [0, 0, 0, 0]]))
  for (let n = 0; n < N; n++) shuffle(opts).forEach((o, pos) => counts[o][pos]++)
  // Expected 25,000 per cell, sd ~137. Tolerance 1% of N (1,000) is ~7 sd.
  // The old sort(() => Math.random() - 0.5) is skewed well beyond this in V8.
  for (const o of opts) {
    for (const c of counts[o]) assert.ok(Math.abs(c - N / 4) < N * 0.01, `${o}: ${counts[o]}`)
  }
})

test('the old comparator sort fails the same check (proves the test can detect bias)', () => {
  const N = 100_000
  const opts = ['A', 'B', 'C', 'D']
  const counts = Object.fromEntries(opts.map(o => [o, [0, 0, 0, 0]]))
  for (let n = 0; n < N; n++) [...opts].sort(() => Math.random() - 0.5).forEach((o, pos) => counts[o][pos]++)
  const worst = Math.max(...opts.flatMap(o => counts[o].map(c => Math.abs(c - N / 4))))
  assert.ok(worst >= N * 0.01, `expected bias, worst deviation ${worst}`)
})
