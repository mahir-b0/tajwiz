import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSaveQueue } from '../src/lib/saveQueue.js'

const silent = () => {}

test('a successful save sends the row and leaves nothing pending', async () => {
  const sent = []
  const q = createSaveQueue(async rows => { sent.push(rows); return { error: null } }, { log: silent })
  await q.save({ id: 1 })
  assert.deepEqual(sent, [[{ id: 1 }]])
  assert.equal(q.size(), 0)
})

test('a failed row is kept and retried together with the next save', async () => {
  const sent = []
  let fail = true
  const q = createSaveQueue(async rows => {
    sent.push(rows)
    return fail ? { error: new Error('offline') } : { error: null }
  }, { log: silent })

  await q.save({ id: 1 })
  assert.equal(q.size(), 1)
  fail = false
  await q.save({ id: 2 })
  assert.deepEqual(sent.at(-1), [{ id: 1 }, { id: 2 }]) // original order kept
  assert.equal(q.size(), 0)
})

test('a thrown error (network failure) is treated like a returned error', async () => {
  let fail = true
  const q = createSaveQueue(async () => { if (fail) throw new TypeError('Failed to fetch'); return {} }, { log: silent })
  await q.save({ id: 1 })
  assert.equal(q.size(), 1)
  fail = false
  await q.flush()
  assert.equal(q.size(), 0)
})

test('save() never rejects, and failures are logged', async () => {
  const logs = []
  const q = createSaveQueue(async () => { throw new Error('boom') }, { log: (...a) => logs.push(a) })
  await assert.doesNotReject(q.save({ id: 1 }))
  assert.equal(logs.length, 1)
})

test('rows are dropped after maxTries so a rejected row cannot block the queue', async () => {
  const logs = []
  const q = createSaveQueue(async () => ({ error: new Error('RLS') }), { maxTries: 3, log: (...a) => logs.push(a) })
  await q.save({ id: 1 })
  await q.flush()
  assert.equal(q.size(), 1)
  await q.flush()
  assert.equal(q.size(), 0)
  assert.match(logs.at(-1)[0], /Dropped 1 row/)
})

test('concurrent saves never send the same row twice', async () => {
  const sent = []
  let release
  const gate = new Promise(r => { release = r })
  const q = createSaveQueue(async rows => { sent.push(...rows); await gate; return {} }, { log: silent })
  const a = q.save({ id: 1 })
  const b = q.save({ id: 2 })
  const c = q.save({ id: 3 })
  release()
  await Promise.all([a, b, c])
  assert.deepEqual(sent.map(r => r.id).sort(), [1, 2, 3])
  assert.equal(q.size(), 0)
})

test('flush on an empty queue does not call insert', async () => {
  let calls = 0
  const q = createSaveQueue(async () => { calls++; return {} }, { log: silent })
  await q.flush()
  assert.equal(calls, 0)
})
