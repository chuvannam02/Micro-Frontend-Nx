import { Question } from './content';

/** Số câu mỗi lượt. Mỗi bài có 6 câu, nên làm lại sẽ ra 3 câu khác. */
export const QUIZ_SIZE = 3;

export interface QuizItem {
  question: Question;
  options: string[];
}

/** Trộn Fisher-Yates: mọi thứ tự có khả năng như nhau. */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Rút câu ngẫu nhiên, ưu tiên câu chưa có trong lượt trước. */
export function drawQuiz(
  pool: readonly Question[],
  last: readonly QuizItem[] = [],
): QuizItem[] {
  const seen = last.map((item) => item.question);
  const fresh = pool.filter((question) => !seen.includes(question));
  return [...shuffle(fresh), ...shuffle(seen)]
    .slice(0, QUIZ_SIZE)
    .map((question) => ({
      question,
      options: shuffle([question.answer, ...question.wrong]),
    }));
}
