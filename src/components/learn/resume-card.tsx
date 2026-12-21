import Link from "next/link";
import { getCourses } from "@/lib/content/courses";
import { findResumePoint } from "@/lib/learning/progress";
import { getLearningState } from "@/lib/learning/user-state";
import { ProgressBar } from "./progress-bar";

/** 前回の続き(ログイン中で、学習途中のコースがあるときだけ表示) */
export async function ResumeCard() {
  const state = await getLearningState();
  if (!state) return null;
  const resume = findResumePoint(await getCourses(), state.progress);
  if (!resume) return null;

  return (
    <Link
      href={`/learn/courses/${resume.course.slug}/lessons/${resume.lesson.slug}`}
      className="group flex flex-col gap-4 rounded-card border border-olive/30 bg-olive-soft/50 p-6 transition-colors duration-500 hover:border-olive md:flex-row md:items-center md:justify-between md:p-7"
    >
      <div className="flex flex-col gap-1.5">
        <p className="eyebrow text-sm">Continue</p>
        <p className="text-xs tracking-[0.1em] text-ink-muted">前回の続きから — {resume.course.title}</p>
        <p className="heading-serif text-lg text-coffee">{resume.lesson.title}</p>
      </div>
      <div className="flex w-full flex-col gap-2 md:w-56">
        <ProgressBar percent={resume.progress.percent} label={`${resume.course.title}の達成率`} />
        <p className="text-xs text-ink-muted">
          {resume.progress.completed} / {resume.progress.total} 完了 ・ 続きを読む →
        </p>
      </div>
    </Link>
  );
}
