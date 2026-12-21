import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/content/markdown";
import { ArticleCard } from "@/components/learn/article-card";
import { LessonCompleteButton, LessonViewRecorder } from "@/components/learn/lesson-actions";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/spinner";
import { getLesson } from "@/lib/content/courses";
import { getLearningState } from "@/lib/learning/user-state";

type Props = PageProps<"/learn/courses/[slug]/lessons/[lesson]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lesson } = await params;
  const found = await getLesson(slug, lesson);
  return found ? { title: `${found.lesson.title}|${found.course.title}` } : { title: "レッスンが見つかりません" };
}

export default function LessonPage({ params }: Props) {
  return (
    <Container width="narrow" className="py-14 md:py-20">
      <Suspense fallback={<LoadingState label="レッスンを読み込んでいます" />}>
        <LessonContent params={params} />
      </Suspense>
    </Container>
  );
}

async function LessonContent({ params }: Pick<Props, "params">) {
  const { slug, lesson: lessonSlug } = await params;
  const found = await getLesson(slug, lessonSlug);
  if (!found) notFound();
  const { course, lesson, article } = found;

  const index = course.lessons.findIndex((l) => l.id === lesson.id);
  const prev = index > 0 ? course.lessons[index - 1] : null;
  const next = index < course.lessons.length - 1 ? course.lessons[index + 1] : null;
  const lessonPath = `/learn/courses/${course.slug}/lessons/${lesson.slug}`;

  return (
    <article className="flex flex-col gap-10">
      <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
        <Link href="/learn/courses" className="hover:text-coffee">
          学習コース
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/learn/courses/${course.slug}`} className="hover:text-coffee">
          {course.title}
        </Link>
      </nav>

      <header className="flex flex-col gap-4">
        <p className="eyebrow text-sm">
          Lesson {index + 1} / {course.lessons.length}
        </p>
        <h1 className="heading-serif text-2xl leading-[1.7] text-coffee md:text-[1.8rem]">{lesson.title}</h1>
        {lesson.summary ? <p className="text-[0.95rem] leading-loose text-ink-muted">{lesson.summary}</p> : null}
        <p className="text-xs text-ink-muted">約{lesson.estimated_minutes}分</p>
      </header>

      <div className="border-t border-line pt-8">
        <Markdown>{lesson.body}</Markdown>
      </div>

      {article ? (
        <section aria-labelledby="article-heading" className="flex flex-col gap-4">
          <h2 id="article-heading" className="text-xs tracking-[0.16em] text-ink-muted">
            図鑑でくわしく読む
          </h2>
          <ArticleCard article={article} />
        </section>
      ) : null}

      <Suspense fallback={<div className="h-14" />}>
        <CompleteSection lessonId={lesson.id} loginHref={`/login?next=${encodeURIComponent(lessonPath)}`} />
      </Suspense>

      <nav aria-label="レッスンの移動" className="grid grid-cols-2 gap-4 border-t border-line pt-8 text-sm">
        <div>
          {prev ? (
            <Link href={`/learn/courses/${course.slug}/lessons/${prev.slug}`} className="flex flex-col gap-1 text-ink-muted hover:text-coffee">
              <span className="text-xs">← 前のレッスン</span>
              <span className="text-coffee">{prev.title}</span>
            </Link>
          ) : (
            <Link href={`/learn/courses/${course.slug}`} className="flex flex-col gap-1 text-ink-muted hover:text-coffee">
              <span className="text-xs">← コースの概要</span>
              <span className="text-coffee">{course.title}</span>
            </Link>
          )}
        </div>
        <div className="text-right">
          {next ? (
            <Link href={`/learn/courses/${course.slug}/lessons/${next.slug}`} className="flex flex-col gap-1 text-ink-muted hover:text-coffee">
              <span className="text-xs">次のレッスン →</span>
              <span className="text-coffee">{next.title}</span>
            </Link>
          ) : (
            <Link href="/learn/courses" className="flex flex-col gap-1 text-ink-muted hover:text-coffee">
              <span className="text-xs">コース一覧へ →</span>
              <span className="text-coffee">次のコースを選ぶ</span>
            </Link>
          )}
        </div>
      </nav>
    </article>
  );
}

async function CompleteSection({ lessonId, loginHref }: { lessonId: string; loginHref: string }) {
  const state = await getLearningState();
  const completed = state?.progress.get(lessonId)?.status === "completed";
  return (
    <div className="rounded-card border border-line bg-paper px-6 py-8">
      {state ? <LessonViewRecorder lessonId={lessonId} /> : null}
      <LessonCompleteButton lessonId={lessonId} completed={completed} signedIn={state !== null} loginHref={loginHref} />
    </div>
  );
}
