import { buildQuiz } from './lib/quiz.js'
import topics from './data/topics.json'
import noon_sakinah from './data/noon_sakinah.json'
import qalqalah from './data/qalqalah.json'
import waqf from './data/waqf.json'

// Question bank lives in src/data/<topic>.json, one file per topic.
// Every question carries a `topic` matching an id in data/topics.json.
// To add a topic: add it to topics.json, create <id>.json, import it here.
// Run `npm run validate` after editing any question.
export const TOPICS = topics

const questions = { noon_sakinah, qalqalah, waqf }

export function generateQuiz(topicIds, count) {
  return buildQuiz(questions, topicIds, count)
}
