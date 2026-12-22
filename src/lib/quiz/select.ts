import type { QuizDifficulty } from "@/types/database";
import type { QuizQuestion } from "./questions";

/** 配列をランダムに並べ替えた新しい配列を返す(Fisher–Yates) */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 4択は選択肢の順番を毎回入れ替える(○×は ○ → × の順のまま) */
export function shuffleOptions(question: QuizQuestion): QuizQuestion {
  return question.type === "multiple_choice" ? { ...question, options: shuffle(question.options) } : question;
}

export type QuestionFilter = { categoryId?: string; difficulty?: QuizDifficulty; ids?: readonly string[] };

/** 条件に合う問題をランダムに count 問選ぶ */
export function pickQuestions(pool: readonly QuizQuestion[], filter: QuestionFilter, count: number): QuizQuestion[] {
  const ids = filter.ids ? new Set(filter.ids) : null;
  const matched = pool.filter(
    (q) =>
      (!filter.categoryId || q.categoryId === filter.categoryId) &&
      (!filter.difficulty || q.difficulty === filter.difficulty) &&
      (!ids || ids.has(q.id)),
  );
  return shuffle(matched).slice(0, count).map(shuffleOptions);
}
