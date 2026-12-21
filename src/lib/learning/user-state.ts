import "server-only";

import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LessonProgress } from "./progress";

export type LearningState = {
  userId: string;
  progress: Map<string, LessonProgress>;
  favoriteArticleIds: Set<string>;
  learnedArticleIds: Set<string>;
};

/**
 * ログイン中のユーザーの学習状況(進捗・お気に入り・学習済み)。未ログインなら null。
 * cookies() を読むため <Suspense> の内側で呼ぶこと。
 */
export const getLearningState = cache(async (): Promise<LearningState | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [progress, favorites, learned] = await Promise.all([
    supabase.from("user_lesson_progress").select("lesson_id, status, completed_at, last_viewed_at").eq("user_id", user.id),
    supabase.from("user_favorite_articles").select("article_id").eq("user_id", user.id),
    supabase.from("user_learned_articles").select("article_id").eq("user_id", user.id),
  ]);

  const error = progress.error ?? favorites.error ?? learned.error;
  if (error) throw new Error(`学習状況の取得に失敗しました: ${error.message}`);

  return {
    userId: user.id,
    progress: new Map((progress.data ?? []).map((p) => [p.lesson_id, p])),
    favoriteArticleIds: new Set((favorites.data ?? []).map((f) => f.article_id)),
    learnedArticleIds: new Set((learned.data ?? []).map((l) => l.article_id)),
  };
});
