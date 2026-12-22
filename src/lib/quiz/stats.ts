import "server-only";

import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { QuizDifficulty, QuizMode } from "@/types/database";
import { DIFFICULTIES, percent } from "./labels";
import type { QuizCategory, QuizQuestion } from "./questions";

/** 集計に使う回答の上限(新しい順)。これより古い回答は集計に含めない */
const ANSWER_LIMIT = 2000;
const ATTEMPT_LIMIT = 30;

export type QuizAnswerRecord = { questionId: string; attemptId: string; isCorrect: boolean; answeredAt: string };

export type QuizAttemptRecord = {
  id: string;
  mode: QuizMode;
  categoryId: string | null;
  difficulty: QuizDifficulty | null;
  totalQuestions: number;
  startedAt: string;
  completedAt: string | null;
  answered: number;
  correct: number;
};

export type QuizHistory = { answers: QuizAnswerRecord[]; attempts: QuizAttemptRecord[] };

/**
 * ログイン中のユーザーのクイズ履歴。未ログインなら null。
 * cookies() を読むため <Suspense> の内側で呼ぶこと。
 */
export const getQuizHistory = cache(async (): Promise<QuizHistory | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [answers, attempts] = await Promise.all([
    supabase
      .from("quiz_answers")
      .select("question_id, attempt_id, is_correct, answered_at")
      .eq("user_id", user.id)
      .order("answered_at", { ascending: false })
      .limit(ANSWER_LIMIT),
    supabase
      .from("quiz_attempts")
      .select("id, mode, category_id, difficulty, total_questions, started_at, completed_at")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(ATTEMPT_LIMIT),
  ]);
  const error = answers.error ?? attempts.error;
  if (error) throw new Error(`クイズの記録の取得に失敗しました: ${error.message}`);

  const answerRecords: QuizAnswerRecord[] = (answers.data ?? []).map((a) => ({
    questionId: a.question_id,
    attemptId: a.attempt_id,
    isCorrect: a.is_correct,
    answeredAt: a.answered_at,
  }));

  const perAttempt = new Map<string, { answered: number; correct: number }>();
  for (const a of answerRecords) {
    const s = perAttempt.get(a.attemptId) ?? { answered: 0, correct: 0 };
    s.answered += 1;
    if (a.isCorrect) s.correct += 1;
    perAttempt.set(a.attemptId, s);
  }

  return {
    answers: answerRecords,
    attempts: (attempts.data ?? [])
      .map((t) => ({
        id: t.id,
        mode: t.mode,
        categoryId: t.category_id,
        difficulty: t.difficulty,
        totalQuestions: t.total_questions,
        startedAt: t.started_at,
        completedAt: t.completed_at,
        answered: perAttempt.get(t.id)?.answered ?? 0,
        correct: perAttempt.get(t.id)?.correct ?? 0,
      }))
      // 1問も答えずに離れた挑戦は表示しない
      .filter((t) => t.answered > 0),
  };
});

export type RateRow = { total: number; correct: number; rate: number | null };

export type QuizStats = RateRow & {
  byCategory: (RateRow & { category: QuizCategory })[];
  byDifficulty: (RateRow & { difficulty: QuizDifficulty; label: string })[];
  /** 苦手なカテゴリ(3問以上答えていて、正答率が低い順に最大2つ。正答率80%以上は含めない) */
  weakCategories: (RateRow & { category: QuizCategory })[];
  /** 最後に答えたときに間違えていた問題(出題中のものだけ) */
  reviewQuestionIds: string[];
};

const WEAK_MIN_ANSWERS = 3;
const WEAK_RATE_BELOW = 80;

function rate(total: number, correct: number): RateRow {
  return { total, correct, rate: percent(correct, total) };
}

export function summarizeQuiz(history: QuizHistory, pool: readonly QuizQuestion[], categories: readonly QuizCategory[]): QuizStats {
  const questionById = new Map(pool.map((q) => [q.id, q]));
  const cat = new Map<string, { total: number; correct: number }>();
  const diff = new Map<QuizDifficulty, { total: number; correct: number }>();
  const latest = new Map<string, boolean>();
  let total = 0;
  let correct = 0;

  // answers は新しい順。問題ごとの最初の1件が「最後の回答」
  for (const a of history.answers) {
    total += 1;
    if (a.isCorrect) correct += 1;
    if (!latest.has(a.questionId)) latest.set(a.questionId, a.isCorrect);
    const q = questionById.get(a.questionId);
    if (!q) continue;
    const c = cat.get(q.categoryId) ?? { total: 0, correct: 0 };
    c.total += 1;
    if (a.isCorrect) c.correct += 1;
    cat.set(q.categoryId, c);
    const d = diff.get(q.difficulty) ?? { total: 0, correct: 0 };
    d.total += 1;
    if (a.isCorrect) d.correct += 1;
    diff.set(q.difficulty, d);
  }

  const byCategory = categories.map((category) => {
    const c = cat.get(category.id) ?? { total: 0, correct: 0 };
    return { category, ...rate(c.total, c.correct) };
  });

  const weakCategories = byCategory
    .filter((c) => c.total >= WEAK_MIN_ANSWERS && c.rate !== null && c.rate < WEAK_RATE_BELOW)
    .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0) || b.total - a.total)
    .slice(0, 2);

  return {
    ...rate(total, correct),
    byCategory,
    byDifficulty: DIFFICULTIES.map((d) => {
      const s = diff.get(d.value) ?? { total: 0, correct: 0 };
      return { difficulty: d.value, label: d.label, ...rate(s.total, s.correct) };
    }),
    weakCategories,
    reviewQuestionIds: [...latest].filter(([id, ok]) => !ok && questionById.has(id)).map(([id]) => id),
  };
}
