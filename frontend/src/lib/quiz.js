import { shuffle } from './shuffle.js'

// Build a quiz of `count` questions from `bank` (topic id -> question[]),
// taking questions round-robin across the selected topics so each topic
// gets an equal share (differing by at most one). If a topic runs out,
// the others fill the remaining slots. Order of questions and options is
// shuffled. rng is injectable for seeded tests.
export function buildQuiz(bank, topics, count, rng = Math.random) {
  const queues = shuffle(topics, rng)
    .filter(t => bank[t]?.length)
    .map(t => shuffle(bank[t], rng))

  const selected = []
  while (selected.length < count && queues.some(q => q.length)) {
    for (const q of queues) {
      if (selected.length >= count) break
      if (q.length) selected.push(q.pop())
    }
  }

  return shuffle(selected, rng).map(q => ({ ...q, options: shuffle(q.options, rng) }))
}
