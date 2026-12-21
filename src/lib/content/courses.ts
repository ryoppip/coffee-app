import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { CoffeeCourseRow, CoffeeLessonRow } from "@/types/database";
import { type ArticleSummary, LEARNING_TAG, getArticlesByIds } from "./articles";

export type LessonSummary = Pick<CoffeeLessonRow, "id" | "slug" | "title" | "summary" | "sort_order" | "estimated_minutes">;

export type Course = Pick<
  CoffeeCourseRow,
  "id" | "slug" | "title" | "description" | "theme" | "level" | "recommended_order" | "cover_image_url"
> & { lessons: LessonSummary[] };

export type Lesson = LessonSummary & Pick<CoffeeLessonRow, "body" | "article_id" | "course_id">;

const COURSE_COLUMNS =
  "id, slug, title, description, theme, level, recommended_order, cover_image_url, lessons:coffee_lessons(id, slug, title, summary, sort_order, estimated_minutes)";

function sortLessons(course: Course): Course {
  return { ...course, lessons: [...course.lessons].sort((a, b) => a.sort_order - b.sort_order) };
}

/** 推奨学習順に並んだコース一覧 */
export async function getCourses(): Promise<Course[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("coffee_courses")
    .select(COURSE_COLUMNS)
    .order("recommended_order")
    .order("level");
  if (error) throw new Error(`コースの取得に失敗しました: ${error.message}`);
  return data.map(sortLessons);
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  const courses = await getCourses();
  return courses.find((c) => c.slug === slug) ?? null;
}

export async function getLesson(
  courseSlug: string,
  lessonSlug: string,
): Promise<{ course: Course; lesson: Lesson; article: ArticleSummary | null } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const course = await getCourseBySlug(courseSlug);
  if (!course) return null;
  const summary = course.lessons.find((l) => l.slug === lessonSlug);
  if (!summary) return null;

  const supabase = createSupabasePublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("coffee_lessons")
    .select("id, slug, title, summary, sort_order, estimated_minutes, body, article_id, course_id")
    .eq("id", summary.id)
    .maybeSingle();
  if (error) throw new Error(`レッスンの取得に失敗しました: ${error.message}`);
  if (!data) return null;

  const [article] = data.article_id ? await getArticlesByIds([data.article_id]) : [];
  return { course, lesson: data, article: article ?? null };
}
