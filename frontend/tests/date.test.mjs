import { test, mock } from 'node:test'
import assert from 'node:assert/strict'

process.env.TZ = 'Australia/Sydney'
const { localDate } = await import('../src/lib/date.js')

test('08:00 Sydney on 2026-12-06 is 2026-12-06 (UTC is still 12-05)', (t) => {
  // 2026-12-06 08:00 AEDT (UTC+11) === 2026-12-05T21:00:00Z
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-05T21:00:00Z') })
  t.after(() => mock.timers.reset())
  assert.equal(new Date().toISOString().split('T')[0], '2026-12-05') // the old bug
  assert.equal(localDate(), '2026-12-06')
  assert.equal(localDate(-1), '2026-12-05')
})

test('yesterday across the DST start (2026-10-04 Sydney)', (t) => {
  // 2026-10-05 00:30 AEDT === 2026-10-04T13:30:00Z; the 4th is only 23h long
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-10-04T13:30:00Z') })
  t.after(() => mock.timers.reset())
  assert.equal(localDate(), '2026-10-05')
  assert.equal(localDate(-1), '2026-10-04')
})
