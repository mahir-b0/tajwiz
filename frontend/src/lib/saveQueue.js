// In-memory queue for rows that must reach the server without blocking the UI.
//
// save(row) adds a row and starts a flush; it returns a promise that never
// rejects, so callers can fire and forget. Each flush sends every pending row
// in one insert(rows) call (Supabase inserts an array in one statement, so it
// succeeds or fails as a whole). A failed batch goes back to the front of the
// queue and is retried on the next save() or flush(). Rows that have failed
// maxTries times are dropped and logged, so one permanently rejected row
// (e.g. an RLS denial after sign-out) cannot block the queue forever.
//
// Rows live only in memory: closing the tab loses anything still pending.
// Persisting them across reloads is backlog item C2.
export function createSaveQueue(insert, { maxTries = 5, log = console.error } = {}) {
  let pending = [] // { row, tries }
  let chain = Promise.resolve()

  async function drain() {
    if (!pending.length) return
    const batch = pending
    pending = []
    let error = null
    try {
      const res = await insert(batch.map(p => p.row))
      error = res?.error ?? null
    } catch (e) {
      error = e
    }
    if (!error) return

    const retry = []
    const dropped = []
    for (const p of batch) {
      p.tries += 1
      ;(p.tries >= maxTries ? dropped : retry).push(p)
    }
    log(`Save failed for ${batch.length} row(s); ${retry.length} queued for retry.`, error)
    if (dropped.length) log(`Dropped ${dropped.length} row(s) after ${maxTries} failed tries.`, dropped.map(p => p.row))
    pending = [...retry, ...pending]
  }

  function flush() {
    chain = chain.then(drain, drain)
    return chain
  }

  function save(row) {
    pending.push({ row, tries: 0 })
    return flush()
  }

  return { save, flush, size: () => pending.length }
}
