import Link from "next/link";
import type { Course } from "@/lib/content/courses";
import type { CourseProgress } from "@/lib/learning/progress";
import { LevelBadge } from "./level-badge";
import { ProgressBar } from "./progress-bar";

export function CourseCard({ course, progress, order }: { course: Course; progress?: CourseProgress | null; order?: number }) {
  const minutes = course.lessons.reduce((sum, l) => sum + l.estimated_minutes, 0);
  return (
    <Link
      href={`/learn/courses/${course.slug}`}
      className="group flex h-full flex-col gap-4 rounded-card border border-line bg-paper p-6 transition-colors duration-500 ease-calm hover:border-beige-deep md:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        {/* 英字の見出しは eyebrow、日本語のテーマは斜体にしない */}
        {order ? (
          <span className="eyebrow text-sm">{`Course ${String(order).padStart(2, "0")}`}</span>
        ) : (
          <span className="text-xs tracking-[0.12em] text-olive">{course.theme}</span>
        )}
        <LevelBadge level={course.level} />
      </div>
      <h3 className="heading-serif text-lg text-coffee">{course.title}</h3>
      <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">{course.description}</p>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        {progress && progress.started ? (
          <>
            <ProgressBar percent={progress.percent} label={`${course.title}の達成率`} />
            <p className="text-xs text-ink-muted">
              {progress.completed} / {progress.total} レッスン完了({progress.percent}%)
            </p>
          </>
        ) : (
          <p className="text-xs text-ink-muted">
            全{course.lessons.length}レッスン・約{minutes}分
          </p>
        )}
      </div>
    </Link>
  );
}
