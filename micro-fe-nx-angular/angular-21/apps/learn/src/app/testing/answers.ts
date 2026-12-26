import { CONTENT, Question } from '../study/content';

/** Lấy câu hỏi có chứa đoạn chữ này. Báo lỗi nếu không có, hoặc có nhiều câu. */
export function question(path: string, ask: string): Question {
  const found = CONTENT[path].questions.filter((q) => q.ask.includes(ask));
  if (found.length !== 1)
    throw new Error(`Có ${found.length} câu hỏi chứa "${ask}"`);
  return found[0];
}

export const answerOf = (path: string, ask: string): string =>
  question(path, ask).answer;
