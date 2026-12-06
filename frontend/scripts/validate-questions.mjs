#!/usr/bin/env node
// Validates the question bank in src/data against the invariants in
// CONTENT-RULES.md. Usage:
//   npm run validate            known issues (known-content-issues.json) warn only
//   npm run validate -- --strict known issues fail too
// This checks consistency only. It is not a tajweed authority: the noon
// sakinah table below is copied from what Learn.jsx currently teaches.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

// Copied from Learn.jsx (noon sakinah section) / CONTENT-RULES.md.
// If a reviewer changes Learn.jsx, update this table to match.
const NOON_SAKINAH_TABLE = {
  Ithaar: ['ء', 'ه', 'ع', 'ح', 'غ', 'خ'],
  'Idghaam with ghunnah': ['ي', 'ن', 'م', 'و'],
  'Idghaam without ghunnah': ['ل', 'ر'],
  Iqlaab: ['ب'],
  Ikhfaa: ['ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك'],
}
const LETTER_TO_RULE = {}
for (const [rule, letters] of Object.entries(NOON_SAKINAH_TABLE)) for (const l of letters) LETTER_TO_RULE[l] = rule

const HAMZA_FORMS = /[أإآؤئ]/g
const ARABIC_LETTER = /[ء-ي]/
const SUKOON = 'ْ'
const TANWEEN = /[ً-ٍ]/
const DIACRITIC = /[ً-ٰٟۖ-ۭـ]/

const normalise = (ch) => ch.replace(HAMZA_FORMS, 'ء')

// Letter named in "followed by ب" / "followed by a throat letter (ء)"
function letterInExplanation(explanation) {
  const m = explanation.match(/followed by[^ء-ي]*([ء-ي])/)
  return m ? normalise(m[1]) : null
}

// First letter after a noon with sukoon or after tanween, in the word
function letterAfterNoonInWord(word) {
  const chars = [...word]
  for (let i = 0; i < chars.length; i++) {
    const isNoonSakinah = chars[i] === 'ن' && chars[i + 1] === SUKOON
    const isTanween = TANWEEN.test(chars[i])
    if (!isNoonSakinah && !isTanween) continue
    for (let k = i + 1; k < chars.length; k++) {
      if (ARABIC_LETTER.test(chars[k]) && !DIACRITIC.test(chars[k])) return normalise(chars[k])
    }
  }
  return null
}

function checkNoonSakinah(q, fail) {
  const letter = letterInExplanation(q.explanation)
  if (!letter) return fail('noon-sakinah-letter', 'explanation does not name the following letter ("followed by X")')
  const rule = LETTER_TO_RULE[letter]
  if (!rule) return fail('noon-sakinah-letter', `letter ${letter} is not in the noon sakinah table`)

  const wordLetter = letterAfterNoonInWord(q.word)
  if (wordLetter && wordLetter !== letter) {
    fail('noon-sakinah-word', `explanation names ${letter} but the word has ${wordLetter} after the noon`)
  }

  const family = rule.startsWith('Idghaam') ? 'Idghaam' : rule
  if (q.answer !== family) {
    fail('noon-sakinah-answer', `${letter} maps to ${family} in Learn.jsx, but answer is "${q.answer}"`)
  }
  if (family === 'Idghaam') {
    const saysWithout = /without ghunnah/i.test(q.explanation)
    const saysWith = /with ghunnah/i.test(q.explanation)
    const expected = rule === 'Idghaam without ghunnah' ? 'without' : 'with'
    if ((expected === 'with' && (saysWithout || !saysWith)) || (expected === 'without' && !saysWithout)) {
      fail('noon-sakinah-ghunnah', `${letter} is listed under "${rule}" in Learn.jsx, but the explanation says "${q.explanation}"`)
    }
  }
}

const isNonEmptyString = (v) => typeof v === 'string' && v.trim() !== ''

// bank: { [fileTopic]: question[] }, topics: [{ id }], known: { "<id>:<check>": reason }
export function validateBank(bank, topics, known = {}) {
  const problems = []
  const topicIds = new Set(topics.map(t => t.id))
  const seenIds = new Map()

  for (const t of topicIds) if (!bank[t]) problems.push({ id: '-', check: 'topic-file', msg: `topic ${t} has no data file` })

  for (const [fileTopic, list] of Object.entries(bank)) {
    if (!topicIds.has(fileTopic)) problems.push({ id: '-', check: 'topic-file', msg: `${fileTopic}.json is not a topic in topics.json` })
    if (!Array.isArray(list)) { problems.push({ id: '-', check: 'topic-file', msg: `${fileTopic}.json is not an array` }); continue }
    const seenPairs = new Map()

    list.forEach((q, index) => {
      const id = isNonEmptyString(q?.id) ? q.id : `${fileTopic}[${index}]`
      const fail = (check, msg) => problems.push({ id, check, msg })

      if (!isNonEmptyString(q?.id)) fail('id', 'missing id')
      else if (seenIds.has(q.id)) fail('id', `duplicate id (also in ${seenIds.get(q.id)})`)
      else seenIds.set(q.id, fileTopic)

      if (!topicIds.has(q.topic)) fail('topic', `topic "${q.topic}" is not one of ${[...topicIds].join(', ')}`)
      else if (q.topic !== fileTopic) fail('topic', `topic "${q.topic}" but stored in ${fileTopic}.json`)

      for (const f of ['word', 'question']) if (!isNonEmptyString(q[f])) fail(f, `missing ${f}`)

      if (!Array.isArray(q.options) || q.options.length !== 4) fail('options', 'must have exactly 4 options')
      else if (!q.options.every(isNonEmptyString)) fail('options', 'every option must be a non-empty string')
      else if (new Set(q.options).size !== 4) fail('options', 'options must be distinct')
      if (!Array.isArray(q.options) || !q.options.includes(q.answer)) fail('answer', `answer "${q.answer}" is not one of the options`)

      if (!isNonEmptyString(q.explanation)) fail('explanation', 'missing explanation')

      const pair = `${q.word}\u0000${q.question}`
      if (seenPairs.has(pair)) fail('duplicate', `same word + question as ${seenPairs.get(pair)}`)
      else seenPairs.set(pair, id)

      if (fileTopic === 'noon_sakinah' && isNonEmptyString(q.explanation) && isNonEmptyString(q.word)) checkNoonSakinah(q, fail)
    })
  }

  const errors = [], knownHits = []
  for (const p of problems) (known[`${p.id}:${p.check}`] ? knownHits : errors).push(p)
  const hitKeys = new Set(knownHits.map(p => `${p.id}:${p.check}`))
  const stale = Object.keys(known).filter(k => !hitKeys.has(k))
  return { errors, knownHits, stale }
}

export function loadBank(dataDir) {
  const topics = JSON.parse(readFileSync(join(dataDir, 'topics.json'), 'utf8'))
  const bank = {}
  for (const f of readdirSync(dataDir).filter(f => f.endsWith('.json') && f !== 'topics.json')) {
    bank[f.slice(0, -5)] = JSON.parse(readFileSync(join(dataDir, f), 'utf8'))
  }
  return { topics, bank }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const here = dirname(fileURLToPath(import.meta.url))
  const strict = process.argv.includes('--strict')
  const dataDir = process.argv.slice(2).find(a => !a.startsWith('--')) ?? join(here, '../src/data')
  const known = strict ? {} : JSON.parse(readFileSync(join(here, 'known-content-issues.json'), 'utf8'))
  const { topics, bank } = loadBank(dataDir)
  const { errors, knownHits, stale } = validateBank(bank, topics, known)
  const total = Object.values(bank).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0)
  const counts = Object.entries(bank).map(([t, l]) => `${t} ${l.length}`).join(', ')

  console.log(`Checked ${total} questions (${counts}).`)
  for (const p of knownHits) console.log(`KNOWN  ${p.id} [${p.check}] ${p.msg}\n       -> ${known[`${p.id}:${p.check}`]}`)
  for (const p of errors) console.log(`ERROR  ${p.id} [${p.check}] ${p.msg}`)
  for (const k of stale) console.log(`ERROR  ${k} is listed in known-content-issues.json but no longer fails. Remove it from that file.`)

  const failed = errors.length + stale.length
  console.log(failed ? `\n${failed} problem(s).` : `\nOK${knownHits.length ? ` (${knownHits.length} known issue(s) awaiting review)` : ''}.`)
  process.exit(failed ? 1 : 0)
}
