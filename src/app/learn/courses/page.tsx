import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CourseCard } from "@/components/learn/course-card";
import { ResumeCard } from "@/components/learn/resume-card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { type Course, getCourses } from "@/lib/content/courses";
import { LEVELS } from "@/lib/content/labels";
import { type LessonProgress, courseProgress } from "@/lib/learning/progress";
import { getLearningState } from "@/lib/learning/user-state";

export const metadata: Metadata = { title: "学習コース" };

export default async function CoursesPage() {
  const courses = await getCourses();
  return (
    <Container className="flex flex-col gap-14 py-14 md:py-20">
      <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
        <Link href="/learn" className="hover:text-coffee">
          学ぶ
        </Link>
        <span className="mx-2">/</span>
        <span>学習コース</span>
      </nav>
      <SectionHeading
        as="h1"
        eyebrow="Courses"
        title="学習コース"
        description="LEVEL 1 の入門から LEVEL 5 の専門まで。番号は推奨する学習の順番です。気になるコースから始めても構いません。"
      />
      <Suspense fallback={null}>
        <ResumeCard />
      </Suspense>
      {courses.length === 0 ? (
        <EmptyState title="コースを準備しています">公開までもう少しお待ちください。</EmptyState>
      ) : (
        <Suspense fallback={<CourseLevels courses={courses} progress={null} />}>
          <CourseLevelsWithProgress courses={courses} />
        </Suspense>
      )}
    </Container>
  );
}

async function CourseLevelsWithProgress({ courses }: { courses: Course[] }) {
  const state = await getLearningState();
  return <CourseLevels courses={courses} progress={state?.progress ?? null} />;
}

function CourseLevels({ courses, progress }: { courses: Course[]; progress: ReadonlyMap<string, LessonProgress> | null }) {
  const order = new Map(courses.map((c, i) => [c.id, i + 1]));
  return (
    <div className="flex flex-col gap-14">
      {LEVELS.map((level) => {
        const items = courses.filter((c) => c.level === level.value);
        if (items.length === 0) return null;
        return (
          <section key={level.value} aria-labelledby={`level-${level.value}`} className="flex flex-col gap-6">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line pb-3">
              <h2 id={`level-${level.value}`} className="heading-serif text-lg text-coffee">
                <span className="font-display mr-3 text-base tracking-[0.16em] text-olive">{level.en}</span>
                {level.label}
              </h2>
              <p className="text-xs text-ink-muted">{level.description}</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((course) => (
                <li key={course.id}>
                  <CourseCard
                    course={course}
                    order={order.get(course.id)}
                    progress={progress ? courseProgress(course, progress) : null}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
