import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { validateBank, loadBank } from '../scripts/validate-questions.mjs'

const dataDir = fileURLToPath(new URL('../src/data', import.meta.url))
const topics = [{ id: 'noon_sakinah' }, { id: 'waqf' }]
const good = () => ({
  noon_sakinah: [
    { id: 'ns1', topic: 'noon_sakinah', word: 'مِنْ بَعْدِ', question: 'Q?', options: ['Ithaar', 'Idghaam', 'Iqlaab', 'Ikhfaa'], answer: 'Iqlaab', explanation: 'Noon sakinah followed by ب applies Iqlaab' },
    { id: 'ns2', topic: 'noon_sakinah', word: 'مِنْ وَلِيٍّ', question: 'Q?', options: ['Ithaar', 'Idghaam', 'Iqlaab', 'Ikhfaa'], answer: 'Idghaam', explanation: 'Noon sakinah followed by و requires Idghaam with ghunnah' },
  ],
  waqf: [
    { id: 'wq1', topic: 'waqf', word: 'م', question: 'Q?', options: ['a', 'b', 'c', 'd'], answer: 'a', explanation: 'x' },
  ],
})
const checks = (bank, known) => validateBank(bank, topics, known).errors.map(e => `${e.id}:${e.check}`)

test('a valid bank passes', () => assert.deepEqual(checks(good()), []))

test('each broken invariant is reported', () => {
  const cases = [
    [b => { b.waqf[0].id = 'ns1' }, 'ns1:id'],
    [b => { b.waqf[0].topic = 'tajweed' }, 'wq1:topic'],
    [b => { b.waqf[0].topic = 'noon_sakinah' }, 'wq1:topic'],
    [b => { b.waqf[0].options = ['a', 'b', 'c'] }, 'wq1:options'],
    [b => { b.waqf[0].options = ['a', 'a', 'c', 'd'] }, 'wq1:options'],
    [b => { b.waqf[0].answer = 'z' }, 'wq1:answer'],
    [b => { b.waqf[0].explanation = '  ' }, 'wq1:explanation'],
    [b => { b.waqf.push({ ...b.waqf[0], id: 'wq2' }) }, 'wq2:duplicate'],
    [b => { b.noon_sakinah[0].answer = 'Ikhfaa' }, 'ns1:noon-sakinah-answer'],
    [b => { b.noon_sakinah[1].explanation = 'Noon sakinah followed by و requires Idghaam without ghunnah' }, 'ns2:noon-sakinah-ghunnah'],
    [b => { b.noon_sakinah[0].explanation = 'Noon sakinah followed by ق requires Ikhfaa'; b.noon_sakinah[0].answer = 'Ikhfaa' }, 'ns1:noon-sakinah-word'],
  ]
  for (const [breakIt, expected] of cases) {
    const b = good(); breakIt(b)
    assert.ok(checks(b).includes(expected), `${expected} not reported, got ${checks(b)}`)
  }
})

test('known issues are not errors, but a stale known issue is reported', () => {
  const b = good(); b.noon_sakinah[0].answer = 'Ikhfaa'
  const r = validateBank(b, topics, { 'ns1:noon-sakinah-answer': 'pending' })
  assert.equal(r.errors.length, 0); assert.equal(r.knownHits.length, 1)
  assert.deepEqual(validateBank(good(), topics, { 'ns1:noon-sakinah-answer': 'pending' }).stale, ['ns1:noon-sakinah-answer'])
})

test('real bank: only ns8 fails, and only on the ghunnah wording (BACKLOG A1)', () => {
  const { bank, topics } = loadBank(dataDir)
  assert.deepEqual(Object.fromEntries(Object.entries(bank).map(([t, l]) => [t, l.length])), { noon_sakinah: 30, qalqalah: 30, waqf: 7 })
  assert.deepEqual(validateBank(bank, topics).errors.map(e => `${e.id}:${e.check}`), ['ns8:noon-sakinah-ghunnah'])
})
