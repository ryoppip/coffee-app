import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProgressBar } from "@/components/learn/progress-bar";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { QUESTION_COUNTS, difficultyLabel } from "@/lib/quiz/labels";
import { getQuestionPool, getQuizCategories } from "@/lib/quiz/questions";
import { type QuizAttemptRecord, type RateRow, getQuizHistory, summarizeQuiz } from "@/lib/quiz/stats";

export const metadata: Metadata = { title: "クイズの記録" };

const MAX_REVIEW = Math.max(...QUESTION_COUNTS);

export default function MyQuizPage() {
  return (
    <Container className="flex flex-col gap-12 py-14 md:py-20">
      <Link href="/mypage" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← マイページ
      </Link>
      <SectionHeading
        as="h1"
        eyebrow="Quiz"
        title="クイズの記録"
        description="正答率と、カテゴリ・難易度ごとの得意不得意、これまでの挑戦の履歴です。"
      />
      <Suspense fallback={<LoadingState label="クイズの記録を読み込んでいます" />}>
        <QuizRecord />
      </Suspense>
    </Container>
  );
}

async function QuizRecord() {
  await requireUser("/mypage/quiz");
  const [history, pool, categories] = await Promise.all([getQuizHistory(), getQuestionPool(), getQuizCategories()]);
  if (!history) return null;

  if (history.answers.length === 0) {
    return (
      <EmptyState title="まだクイズの記録がありません" action={<ButtonLink href="/quiz">クイズに挑戦する</ButtonLink>}>
        答えた問題の正誤がここに記録され、正答率や苦手なカテゴリが分かるようになります。
      </EmptyState>
    );
  }

  const stats = summarizeQuiz(history, pool, categories);
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const fmt = new Intl.DateTimeFormat("ja-JP", {
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  });
  const reviewCount = Math.min(stats.reviewQuestionIds.length, MAX_REVIEW);

  return (
    <div className="flex flex-col gap-16">
      <dl className="grid grid-cols-3 divide-x divide-line rounded-card border border-line bg-paper text-center">
        <Stat label="正答率" value={`${stats.rate ?? 0}`} unit="%" />
        <Stat label="回答した問題" value={`${stats.total}`} unit="問" />
        <Stat label="正解した問題" value={`${stats.correct}`} unit="問" />
      </dl>

      <section aria-labelledby="quiz-weak" className="flex flex-col gap-5 rounded-card border border-line bg-cream/60 p-6 md:p-8">
        <h2 id="quiz-weak" className="heading-serif text-lg text-coffee">
          苦手なカテゴリ
        </h2>
        {stats.weakCategories.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {stats.weakCategories.map((w) => (
              <li key={w.category.id} className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  <span className="text-coffee">{w.category.name}</span>
                  <span className="ml-2 text-sm text-ink-muted">
                    正答率 {w.rate}%({w.correct} / {w.total} 問)
                  </span>
                </p>
                <ButtonLink href={`/quiz/play?category=${w.category.slug}`} variant="secondary">
                  このカテゴリに挑戦
                </ButtonLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm leading-[1.9] text-ink-muted">
            いまのところ、目立って苦手なカテゴリはありません。3問以上答えたカテゴリのうち、正答率が80%未満のものをここに表示します。
          </p>
        )}
        {reviewCount > 0 ? (
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
            <ButtonLink href={`/quiz/play?review=1&count=${MAX_REVIEW}`}>間違えた問題に再挑戦({reviewCount}問)</ButtonLink>
            <p className="text-xs leading-relaxed text-ink-muted">最後に答えたときに間違えた問題から出題します。</p>
          </div>
        ) : null}
      </section>

      <div className="grid gap-12 md:grid-cols-2">
        <section aria-labelledby="quiz-by-category" className="flex flex-col gap-5">
          <h2 id="quiz-by-category" className="heading-serif text-lg text-coffee">
            カテゴリ別の正答率
          </h2>
          <ul className="flex flex-col gap-4">
            {stats.byCategory.map((c) => (
              <RateItem key={c.category.id} label={c.category.name} row={c} />
            ))}
          </ul>
        </section>
        <section aria-labelledby="quiz-by-difficulty" className="flex flex-col gap-5">
          <h2 id="quiz-by-difficulty" className="heading-serif text-lg text-coffee">
            難易度別の正答率
          </h2>
          <ul className="flex flex-col gap-4">
            {stats.byDifficulty.map((d) => (
              <RateItem key={d.difficulty} label={d.label} row={d} />
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="quiz-history" className="flex flex-col gap-5">
        <h2 id="quiz-history" className="heading-serif text-lg text-coffee">
          回答履歴
        </h2>
        <p className="-mt-2 text-xs text-ink-muted">最近の{history.attempts.length}回分を表示しています。</p>
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {history.attempts.map((a) => (
            <AttemptItem
              key={a.id}
              attempt={a}
              when={fmt.format(new Date(a.startedAt))}
              title={attemptTitle(a, categoryById.get(a.categoryId ?? "")?.name)}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

function attemptTitle(a: QuizAttemptRecord, categoryName: string | undefined): string {
  if (a.mode === "retry") return "間違えた問題に再挑戦";
  return [categoryName ?? "すべてのカテゴリ", difficultyLabel(a.difficulty) ?? "すべての難易度"].join(" ・ ");
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex flex-col gap-1 px-3 py-6">
      <dt className="text-[0.7rem] tracking-[0.04em] text-ink-muted sm:text-xs sm:tracking-[0.1em]">{label}</dt>
      <dd className="font-display text-3xl text-coffee">
        {value}
        <span className="ml-0.5 text-sm">{unit}</span>
      </dd>
    </div>
  );
}

function RateItem({ label, row }: { label: string; row: RateRow }) {
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-ink-muted">
          {row.rate === null ? (
            "まだ回答なし"
          ) : (
            <>
              <span className="text-coffee">{row.rate}%</span>({row.correct} / {row.total})
            </>
          )}
        </span>
      </div>
      <ProgressBar percent={row.rate ?? 0} label={`${label}の正答率`} />
    </li>
  );
}

function AttemptItem({ attempt, when, title }: { attempt: QuizAttemptRecord; when: string; title: string }) {
  const wrong = attempt.answered - attempt.correct;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="flex flex-col gap-1">
        <p className="text-[0.95rem]">{title}</p>
        <p className="text-xs text-ink-muted">
          {when}
          {attempt.completedAt ? null : <span className="ml-2 rounded-full border border-line px-2 py-0.5">途中まで</span>}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <p className="text-sm">
          <span className="font-display text-xl text-coffee">{attempt.correct}</span>
          <span className="text-ink-muted"> / {attempt.answered} 問正解</span>
        </p>
        {wrong > 0 ? (
          <Link href={`/quiz/play?retry=${attempt.id}&count=${MAX_REVIEW}`} className="text-xs text-coffee underline underline-offset-4">
            間違えた{wrong}問に再挑戦
          </Link>
        ) : null}
      </div>
    </li>
  );
}
