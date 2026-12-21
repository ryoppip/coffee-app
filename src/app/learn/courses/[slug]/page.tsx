import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LevelBadge } from "@/components/learn/level-badge";
import { ProgressBar } from "@/components/learn/progress-bar";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/spinner";
import { type Course, getCourseBySlug } from "@/lib/content/courses";
import { type LessonProgress, courseProgress } from "@/lib/learning/progress";
import { getLearningState } from "@/lib/learning/user-state";

export async function generateMetadata({ params }: PageProps<"/learn/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  return course ? { title: course.title, description: course.description } : { title: "コースが見つかりません" };
}

export default function CoursePage({ params }: PageProps<"/learn/courses/[slug]">) {
  return (
    <Container width="narrow" className="py-14 md:py-20">
      <Suspense fallback={<LoadingState label="コースを読み込んでいます" />}>
        <CourseContent params={params} />
      </Suspense>
    </Container>
  );
}

async function CourseContent({ params }: Pick<PageProps<"/learn/courses/[slug]">, "params">) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  const minutes = course.lessons.reduce((sum, l) => sum + l.estimated_minutes, 0);

  return (
    <div className="flex flex-col gap-10">
      <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
        <Link href="/learn" className="hover:text-coffee">
          学ぶ
        </Link>
        <span className="mx-2">/</span>
        <Link href="/learn/courses" className="hover:text-coffee">
          学習コース
        </Link>
      </nav>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow text-sm">{course.theme}</span>
          <LevelBadge level={course.level} />
        </div>
        <h1 className="heading-serif text-2xl leading-[1.7] text-coffee md:text-[1.9rem]">{course.title}</h1>
        <p className="text-[0.95rem] leading-loose text-ink-muted">{course.description}</p>
        <p className="text-xs text-ink-muted">
          全{course.lessons.length}レッスン・約{minutes}分
        </p>
      </header>

      {course.lessons.length === 0 ? (
        <EmptyState title="レッスンを準備しています" />
      ) : (
        <Suspense fallback={<LessonList course={course} progress={null} />}>
          <LessonListWithProgress course={course} />
        </Suspense>
      )}
    </div>
  );
}

async function LessonListWithProgress({ course }: { course: Course }) {
  const state = await getLearningState();
  return <LessonList course={course} progress={state?.progress ?? null} />;
}

function LessonList({ course, progress }: { course: Course; progress: ReadonlyMap<string, LessonProgress> | null }) {
  const cp = progress ? courseProgress(course, progress) : null;
  const target = cp?.nextLesson ?? course.lessons[0];
  const ctaLabel = !cp || !cp.started ? "最初のレッスンから始める" : cp.nextLesson ? "続きから学ぶ" : "最初から復習する";

  return (
    <div className="flex flex-col gap-8">
      {cp ? (
        <div className="flex flex-col gap-2">
          <ProgressBar percent={cp.percent} label={`${course.title}の達成率`} />
          <p className="text-xs text-ink-muted">
            達成率 {cp.percent}%({cp.completed} / {cp.total} レッスン完了)
            {cp.total > 0 && !cp.nextLesson ? " — このコースを修了しました。" : ""}
          </p>
        </div>
      ) : null}
      {target ? (
        <div>
          <ButtonLink href={`/learn/courses/${course.slug}/lessons/${target.slug}`} size="lg">
            {ctaLabel}
          </ButtonLink>
        </div>
      ) : null}
      <ol className="flex flex-col divide-y divide-line border-y border-line">
        {course.lessons.map((lesson, i) => {
          const status = progress?.get(lesson.id)?.status;
          return (
            <li key={lesson.id}>
              <Link
                href={`/learn/courses/${course.slug}/lessons/${lesson.slug}`}
                className="group flex items-start gap-5 py-5 transition-colors hover:bg-paper md:px-3"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs ${
                    status === "completed" ? "border-olive bg-olive text-ivory" : "border-line text-ink-muted"
                  }`}
                >
                  {status === "completed" ? "✓" : i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="heading-serif text-[1.02rem] text-coffee">{lesson.title}</span>
                  <span className="text-sm leading-relaxed text-ink-muted">{lesson.summary}</span>
                  <span className="text-xs text-ink-muted">
                    約{lesson.estimated_minutes}分
                    {status === "completed" ? " ・ 完了" : status === "in_progress" ? " ・ 学習中" : ""}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
