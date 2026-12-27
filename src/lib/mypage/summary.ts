import "server-only";

import { getPublishedCafes, getFavoriteCafeIds } from "@/lib/cafes/cafes";
import { getCourses } from "@/lib/content/courses";
import { getLearningState } from "@/lib/learning/user-state";
import { getQuizHistory } from "@/lib/quiz/stats";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RecentRecord = {
  kind: "tasting" | "recipe" | "roast";
  id: string;
  title: string;
  /** 飲んだ日・焙煎日など、記録に書かれた日付(ない場合は登録日) */
  date: string;
  createdAt: string;
};

export type MyPageSummary = {
  learning: { completedLessons: number; totalLessons: number; percent: number; learnedArticles: number; completedCourses: number };
  quiz: { answered: number; correct: number; rate: number | null };
  favorites: { articles: number; cafes: number };
  records: { tasting: number; recipes: number; favoriteRecipes: number; roasts: number; beans: number };
  recent: RecentRecord[];
  /** 登録した日を1日目として数えた日数 */
  days: number | null;
};

const DAY = 24 * 60 * 60 * 1000;

const RECENT_LIMIT = 5;

/**
 * マイページの「これまでの道のり」に使う数字。
 * cookies() を読むため <Suspense> の内側で、本人確認(requireUser)のあとに呼ぶこと。
 */
export async function getMyPageSummary(userId: string, startedAt: string | null): Promise<MyPageSummary> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase の接続設定が見つかりません。");

  const count = (table: "tasting_notes" | "brewing_recipes" | "roasting_records" | "green_beans") =>
    supabase.from(table).select("id", { count: "exact", head: true }).eq("user_id", userId);

  const [learning, courses, quiz, favoriteCafeIds, cafes, tasting, recipes, favoriteRecipes, roasts, beans, recentTasting, recentRecipes, recentRoasts] =
    await Promise.all([
      getLearningState(),
      getCourses(),
      getQuizHistory(),
      getFavoriteCafeIds(),
      getPublishedCafes(),
      count("tasting_notes"),
      count("brewing_recipes"),
      supabase.from("brewing_recipes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_favorite", true),
      count("roasting_records"),
      // 記録が1件以上ある豆の種類
      supabase.from("green_beans").select("id, roasting_records!inner(id)", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("tasting_notes").select("id, coffee_name, tasted_on, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(RECENT_LIMIT),
      supabase.from("brewing_recipes").select("id, name, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(RECENT_LIMIT),
      supabase.from("roasting_records").select("id, bean_name, roasted_on, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(RECENT_LIMIT),
    ]);

  const error =
    tasting.error ?? recipes.error ?? favoriteRecipes.error ?? roasts.error ?? beans.error ?? recentTasting.error ?? recentRecipes.error ?? recentRoasts.error;
  if (error) throw new Error(`記録の件数の取得に失敗しました: ${error.message}`);

  // 学習:公開中のコースのレッスンだけを数える
  const progress = learning?.progress ?? new Map();
  const lessonIds = courses.flatMap((c) => c.lessons.map((l) => l.id));
  const completedLessons = lessonIds.filter((id) => progress.get(id)?.status === "completed").length;
  const completedCourses = courses.filter((c) => c.lessons.length > 0 && c.lessons.every((l) => progress.get(l.id)?.status === "completed")).length;

  // クイズ
  const answers = quiz?.answers ?? [];
  const correct = answers.filter((a) => a.isCorrect).length;

  // お気に入りの店舗:公開中のものだけ(お気に入り一覧と同じ数になるように)
  const favoriteCafes = favoriteCafeIds ? cafes.filter((c) => favoriteCafeIds.has(c.id)).length : 0;

  const recent: RecentRecord[] = [
    ...(recentTasting.data ?? []).map((r) => ({ kind: "tasting" as const, id: r.id, title: r.coffee_name, date: r.tasted_on, createdAt: r.created_at })),
    ...(recentRecipes.data ?? []).map((r) => ({ kind: "recipe" as const, id: r.id, title: r.name, date: r.created_at.slice(0, 10), createdAt: r.created_at })),
    ...(recentRoasts.data ?? []).map((r) => ({ kind: "roast" as const, id: r.id, title: r.bean_name, date: r.roasted_on, createdAt: r.created_at })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_LIMIT);

  return {
    learning: {
      completedLessons,
      totalLessons: lessonIds.length,
      percent: lessonIds.length === 0 ? 0 : Math.round((completedLessons / lessonIds.length) * 100),
      learnedArticles: learning?.learnedArticleIds.size ?? 0,
      completedCourses,
    },
    quiz: { answered: answers.length, correct, rate: answers.length === 0 ? null : Math.round((correct / answers.length) * 100) },
    favorites: { articles: learning?.favoriteArticleIds.size ?? 0, cafes: favoriteCafes },
    records: {
      tasting: tasting.count ?? 0,
      recipes: recipes.count ?? 0,
      favoriteRecipes: favoriteRecipes.count ?? 0,
      roasts: roasts.count ?? 0,
      beans: beans.count ?? 0,
    },
    recent,
    days: startedAt ? Math.max(1, Math.floor((Date.now() - new Date(startedAt).getTime()) / DAY) + 1) : null,
  };
}
