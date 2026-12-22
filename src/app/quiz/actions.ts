"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const answerSchema = z.object({
  questionId: z.uuid(),
  optionId: z.uuid(),
  attemptId: z.uuid().nullable(),
  session: z.object({
    mode: z.enum(["category", "difficulty", "random", "retry"]),
    categoryId: z.uuid().nullable(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).nullable(),
    total: z.int().min(1).max(50),
  }),
});

export type AnswerInput = z.input<typeof answerSchema>;

export type AnswerResult =
  | {
      ok: true;
      isCorrect: boolean;
      correctOptionId: string;
      explanation: string;
      /** 記録先の挑戦。未ログイン・記録に失敗したときは null */
      attemptId: string | null;
      /** ログイン中なのに記録できなかったとき true */
      notRecorded: boolean;
    }
  | { ok: false; error: string };

const JUDGE_FAILED = "答え合わせができませんでした。時間をおいて、もう一度お試しください。";

/**
 * 回答を判定する。正解と解説はここで初めてクライアントに返す。
 * ログイン中なら、最初の回答で挑戦(quiz_attempts)を作り、回答を記録する。
 */
export async function answerQuestion(input: AnswerInput): Promise<AnswerResult> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "問題が見つかりませんでした。" };
  const { questionId, optionId, session } = parsed.data;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase の接続設定が見つかりません。" };

  // Server Action は外部から直接呼べるため、記録するかどうかはここで本人確認して決める
  const user = await getCurrentUser();
  let attemptId = user ? parsed.data.attemptId : null;
  let notRecorded = false;

  if (user && !attemptId) {
    const { data, error } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: user.id,
        mode: session.mode,
        category_id: session.categoryId,
        difficulty: session.difficulty,
        total_questions: session.total,
      })
      .select("id")
      .single();
    if (error) notRecorded = true;
    else attemptId = data.id;
  }

  let result = await supabase.rpc("answer_quiz_question", {
    p_question_id: questionId,
    p_option_id: optionId,
    ...(attemptId ? { p_attempt_id: attemptId } : {}),
  });

  // 挑戦が見つからない(完了済み・他人のもの)場合は、記録せずに判定だけ行う
  if (result.error && attemptId) {
    attemptId = null;
    notRecorded = true;
    result = await supabase.rpc("answer_quiz_question", { p_question_id: questionId, p_option_id: optionId });
  }

  const row = result.data?.[0];
  if (result.error || !row) return { ok: false, error: JUDGE_FAILED };

  return {
    ok: true,
    isCorrect: row.is_correct,
    correctOptionId: row.correct_option_id,
    explanation: row.explanation,
    attemptId,
    notRecorded: Boolean(user) && notRecorded,
  };
}

/** 挑戦を完了にする(結果画面を開いたとき) */
export async function completeAttempt(attemptId: string): Promise<void> {
  if (!z.uuid().safeParse(attemptId).success) return;
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase
    .from("quiz_attempts")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .is("completed_at", null);
}
