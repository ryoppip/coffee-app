import type { Course, LessonSummary } from "@/lib/content/courses";
import type { LessonStatus } from "@/types/database";

export type LessonProgress = {
  lesson_id: string;
  status: LessonStatus;
  completed_at: string | null;
  last_viewed_at: string;
};

export type CourseProgress = {
  completed: number;
  total: number;
  /** 0〜100 の整数 */
  percent: number;
  /** 次に学ぶレッスン(すべて完了なら null) */
  nextLesson: LessonSummary | null;
  started: boolean;
};

export function courseProgress(course: Course, progress: ReadonlyMap<string, LessonProgress>): CourseProgress {
  const total = course.lessons.length;
  let completed = 0;
  let started = false;
  let nextLesson: LessonSummary | null = null;
  for (const lesson of course.lessons) {
    const p = progress.get(lesson.id);
    if (p) started = true;
    if (p?.status === "completed") completed += 1;
    else if (!nextLesson) nextLesson = lesson;
  }
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    nextLesson,
    started,
  };
}

export type ResumePoint = { course: Course; lesson: LessonSummary; progress: CourseProgress };

/** 前回の続き:最後に開いたレッスンが属する、未完了のコースの次のレッスン */
export function findResumePoint(
  courses: readonly Course[],
  progress: ReadonlyMap<string, LessonProgress>,
): ResumePoint | null {
  const lessonToCourse = new Map<string, Course>();
  for (const course of courses) for (const lesson of course.lessons) lessonToCourse.set(lesson.id, course);

  const recent = [...progress.values()].sort((a, b) => b.last_viewed_at.localeCompare(a.last_viewed_at));
  for (const p of recent) {
    const course = lessonToCourse.get(p.lesson_id);
    if (!course) continue;
    const cp = courseProgress(course, progress);
    if (!cp.nextLesson) continue;
    // 開いたまま未完了のレッスンがあればそこから、完了済みなら次のレッスンから
    const viewed = course.lessons.find((l) => l.id === p.lesson_id);
    const lesson = p.status === "in_progress" && viewed ? viewed : cp.nextLesson;
    return { course, lesson, progress: cp };
  }
  return null;
}
