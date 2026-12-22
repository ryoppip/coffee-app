import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { QuizDifficulty, QuizQuestionType } from "@/types/database";

/** クイズの問題データのキャッシュタグ。問題を更新したら updateTag で破棄する。 */
export const QUIZ_TAG = "quiz";

export type QuizCategory = { id: string; slug: string; name: string };

export type QuizOption = { id: string; label: string };

/**
 * 出題用の問題。正解(is_correct)と解説はここには含めない。
 * 判定と解説は、回答時に answer_quiz_question 関数からだけ受け取る。
 */
export type QuizQuestion = {
  id: string;
  categoryId: string;
  difficulty: QuizDifficulty;
  type: QuizQuestionType;
  question: string;
  options: QuizOption[];
  article: { slug: string; title: string } | null;
};

function quizError(what: string, message: string): Error {
  return new Error(`${what}の取得に失敗しました: ${message}`);
}

export async function getQuizCategories(): Promise<QuizCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(QUIZ_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("quiz_categories").select("id, slug, name").order("sort_order");
  if (error) throw quizError("クイズのカテゴリ", error.message);
  return data;
}

/** 公開中のすべての問題(数百問程度を想定。出題はこの中からアプリ側で選ぶ) */
export async function getQuestionPool(): Promise<QuizQuestion[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(QUIZ_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("quiz_questions")
    .select(
      "id, category_id, difficulty, question_type, question, options:quiz_options(id, label, sort_order), article:coffee_articles(slug, title)",
    )
    .order("created_at");
  if (error) throw quizError("クイズの問題", error.message);

  return data
    .filter((q) => q.options.length >= 2)
    .map((q) => ({
      id: q.id,
      categoryId: q.category_id,
      difficulty: q.difficulty,
      type: q.question_type,
      question: q.question,
      options: [...q.options].sort((a, b) => a.sort_order - b.sort_order).map(({ id, label }) => ({ id, label })),
      article: q.article,
    }));
}

export type QuestionCounts = {
  total: number;
  byCategory: Record<string, number>;
  byDifficulty: Record<QuizDifficulty, number>;
};

export function countQuestions(pool: QuizQuestion[]): QuestionCounts {
  const counts: QuestionCounts = { total: pool.length, byCategory: {}, byDifficulty: { beginner: 0, intermediate: 0, advanced: 0 } };
  for (const q of pool) {
    counts.byCategory[q.categoryId] = (counts.byCategory[q.categoryId] ?? 0) + 1;
    counts.byDifficulty[q.difficulty] += 1;
  }
  return counts;
}
