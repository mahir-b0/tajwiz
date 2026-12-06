// Percent of the quiz the user has answered. The current question counts
// once its answer is revealed, so the bar reaches 100% on the last one.
export function quizProgress(current, total, revealed) {
  if (!total) return 0
  const answered = Math.min(current + (revealed ? 1 : 0), total)
  return (answered / total) * 100
}
