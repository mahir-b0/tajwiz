import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { resolveTheme, applyTheme, currentTheme, THEME_KEY } = await import('../src/lib/theme.js')

function fakeDom({ storageThrows = false } = {}) {
  const attrs = {}
  const classes = new Set()
  const store = {}
  globalThis.document = {
    documentElement: {
      getAttribute: (k) => attrs[k] ?? null,
      setAttribute: (k, v) => { attrs[k] = v },
      classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
    },
  }
  globalThis.localStorage = {
    getItem: (k) => { if (storageThrows) throw new Error('denied'); return store[k] ?? null },
    setItem: (k, v) => { if (storageThrows) throw new Error('denied'); store[k] = v },
  }
  return { attrs, classes, store }
}

test('resolveTheme: stored choice wins, else OS preference, else dark', () => {
  assert.equal(resolveTheme('light', false), 'light')
  assert.equal(resolveTheme('dark', true), 'dark')
  assert.equal(resolveTheme(null, true), 'light')
  assert.equal(resolveTheme(null, false), 'dark')
  assert.equal(resolveTheme('garbage', false), 'dark')
})

test('applyTheme sets data-theme, persists, and clears the switching class', async () => {
  const { attrs, classes, store } = fakeDom()
  applyTheme('light')
  assert.equal(attrs['data-theme'], 'light')
  assert.equal(store[THEME_KEY], 'light')
  assert.ok(classes.has('theme-switching'))
  assert.equal(currentTheme(), 'light')
  await new Promise((r) => setTimeout(r, 300))
  assert.ok(!classes.has('theme-switching'))
})

test('applyTheme still switches when localStorage throws', () => {
  const { attrs } = fakeDom({ storageThrows: true })
  assert.doesNotThrow(() => applyTheme('light'))
  assert.equal(attrs['data-theme'], 'light')
})

test('inline script in index.html uses the same key and rules', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const src = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  for (const [stored, prefersLight, want] of [
    ['light', false, 'light'], ['dark', true, 'dark'], [null, true, 'light'], [null, false, 'dark'], ['x', false, 'dark'],
  ]) {
    const { attrs } = fakeDom()
    globalThis.localStorage.getItem = (k) => (k === THEME_KEY ? stored : null)
    globalThis.window = { matchMedia: () => ({ matches: prefersLight }) }
    new Function(src)()
    assert.equal(attrs['data-theme'], want)
    assert.equal(want, resolveTheme(stored, prefersLight))
  }
})
