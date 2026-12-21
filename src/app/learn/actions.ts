"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string; needsLogin?: boolean };

const idSchema = z.uuid();

async function authorize(): Promise<
  | { ok: true; userId: string; supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>> }
  | { ok: false; result: ActionResult }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, result: { ok: false, needsLogin: true, error: "ログインすると記録を残せます。" } };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, result: { ok: false, error: "Supabase の接続設定が見つかりません。" } };
  return { ok: true, userId: user.id, supabase };
}

const SAVE_FAILED = "保存できませんでした。時間をおいて再度お試しください。";

/** 図鑑記事のお気に入り・学習済みを切り替える */
export async function setArticleMark(
  kind: "favorite" | "learned",
  articleId: string,
  on: boolean,
): Promise<ActionResult> {
  if (!idSchema.safeParse(articleId).success) return { ok: false, error: "記事が見つかりません。" };
  const auth = await authorize();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;

  const table = kind === "favorite" ? "user_favorite_articles" : "user_learned_articles";
  const { error } = on
    ? await supabase.from(table).upsert({ user_id: userId, article_id: articleId }, { onConflict: "user_id,article_id", ignoreDuplicates: true })
    : await supabase.from(table).delete().eq("user_id", userId).eq("article_id", articleId);

  if (error) return { ok: false, error: SAVE_FAILED };
  refresh();
  return { ok: true };
}

/** レッスンを開いたことを記録する(完了状態は変えない) */
export async function recordLessonView(lessonId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(lessonId).success) return { ok: false, error: "レッスンが見つかりません。" };
  const auth = await authorize();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;

  const { error } = await supabase
    .from("user_lesson_progress")
    .upsert(
      { user_id: userId, lesson_id: lessonId, last_viewed_at: new Date().toISOString() },
      { onConflict: "user_id,lesson_id" },
    );
  if (error) return { ok: false, error: SAVE_FAILED };
  return { ok: true };
}

/** レッスンの完了・未完了を切り替える */
export async function setLessonCompleted(lessonId: string, completed: boolean): Promise<ActionResult> {
  if (!idSchema.safeParse(lessonId).success) return { ok: false, error: "レッスンが見つかりません。" };
  const auth = await authorize();
  if (!auth.ok) return auth.result;
  const { supabase, userId } = auth;

  const now = new Date().toISOString();
  const { error } = await supabase.from("user_lesson_progress").upsert(
    {
      user_id: userId,
      lesson_id: lessonId,
      status: completed ? "completed" : "in_progress",
      completed_at: completed ? now : null,
      last_viewed_at: now,
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) return { ok: false, error: SAVE_FAILED };
  refresh();
  return { ok: true };
}
