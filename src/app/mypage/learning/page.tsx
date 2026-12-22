import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/learn/article-card";
import { CourseCard } from "@/components/learn/course-card";
import { ResumeCard } from "@/components/learn/resume-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { getArticlesByIds } from "@/lib/content/articles";
import { getCourses } from "@/lib/content/courses";
import { courseProgress } from "@/lib/learning/progress";
import { getLearningState } from "@/lib/learning/user-state";

export const metadata: Metadata = { title: "学習の記録" };

export default function MyLearningPage() {
  return (
    <Container className="flex flex-col gap-12 py-14 md:py-20">
      <Link href="/mypage" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← マイページ
      </Link>
      <SectionHeading as="h1" eyebrow="Progress" title="学習の記録" description="コースの達成率と、これまでに学んだことの履歴です。" />
      <Suspense fallback={<LoadingState label="学習の記録を読み込んでいます" />}>
        <LearningContent />
      </Suspense>
    </Container>
  );
}

async function LearningContent() {
  await requireUser("/mypage/learning");
  const [state, courses] = await Promise.all([getLearningState(), getCourses()]);
  if (!state) return null;

  const started = courses
    .map((course) => ({ course, progress: courseProgress(course, state.progress) }))
    .filter((c) => c.progress.started);
  const completedLessons = [...state.progress.values()].filter((p) => p.status === "completed").length;
  const learnedArticles = await getArticlesByIds([...state.learnedArticleIds]);

  // 学習履歴:最近開いた・完了したレッスン
  const lessonIndex = new Map(
    courses.flatMap((course) => course.lessons.map((lesson) => [lesson.id, { course, lesson }] as const)),
  );
  const history = [...state.progress.values()]
    .sort((a, b) => b.last_viewed_at.localeCompare(a.last_viewed_at))
    .slice(0, 12)
    .flatMap((p) => {
      const found = lessonIndex.get(p.lesson_id);
      return found ? [{ ...found, progress: p }] : [];
    });
  const fmt = new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", timeZone: "Asia/Tokyo" });

  return (
    <div className="flex flex-col gap-16">
      <dl className="grid grid-cols-3 divide-x divide-line rounded-card border border-line bg-paper text-center">
        <Stat label="完了レッスン" value={completedLessons} />
        <Stat label="修了コース" value={started.filter((c) => c.progress.total > 0 && !c.progress.nextLesson).length} />
        <Stat label="学習済みの記事" value={state.learnedArticleIds.size} />
      </dl>

      <ResumeCard />

      <section aria-labelledby="courses-heading" className="flex flex-col gap-6">
        <h2 id="courses-heading" className="heading-serif text-xl text-coffee">
          コースごとの達成率
        </h2>
        {started.length === 0 ? (
          <EmptyState title="まだ始めたコースはありません" action={<ButtonLink href="/learn/courses" variant="secondary">コースを選ぶ</ButtonLink>}>
            最初の一歩には「LEVEL 1 入門」のコースがおすすめです。
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {started.map(({ course, progress }) => (
              <li key={course.id}>
                <CourseCard course={course} progress={progress} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {history.length > 0 ? (
        <section aria-labelledby="history-heading" className="flex flex-col gap-6">
          <h2 id="history-heading" className="heading-serif text-xl text-coffee">
            学習履歴
          </h2>
          <ol className="flex flex-col divide-y divide-line border-y border-line">
            {history.map(({ course, lesson, progress }) => (
              <li key={lesson.id}>
                <Link
                  href={`/learn/courses/${course.slug}/lessons/${lesson.slug}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 py-4 hover:bg-paper md:px-3"
                >
                  <span className="flex flex-col">
                    <span className="text-xs text-ink-muted">{course.title}</span>
                    <span className="text-coffee">{lesson.title}</span>
                  </span>
                  <span className="text-xs text-ink-muted">
                    {progress.status === "completed" && progress.completed_at
                      ? `${fmt.format(new Date(progress.completed_at))} に完了`
                      : `${fmt.format(new Date(progress.last_viewed_at))} に学習`}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="learned-heading" className="flex flex-col gap-6">
        <h2 id="learned-heading" className="heading-serif text-xl text-coffee">
          学習済みの記事
        </h2>
        {learnedArticles.length === 0 ? (
          <EmptyState title="学習済みの記事はまだありません" action={<ButtonLink href="/learn/articles" variant="secondary">図鑑を開く</ButtonLink>}>
            記事を読み終えたら「学習済みにする」を押すと、ここに並びます。
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {learnedArticles.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} learned />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 px-3 py-6">
      <dt className="text-[0.7rem] tracking-[0.04em] text-ink-muted sm:text-xs sm:tracking-[0.1em]">{label}</dt>
      <dd className="font-display text-3xl text-coffee">{value}</dd>
    </div>
  );
}
