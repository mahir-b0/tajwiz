// Unbiased Fisher-Yates shuffle. Returns a new array; the input is not changed.
// rng is injectable so tests can use a seeded generator.
export function shuffle(items, rng = Math.random) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
