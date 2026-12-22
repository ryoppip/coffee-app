import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { DEFAULT_QUESTION_COUNT, DIFFICULTIES, QUESTION_COUNTS, percent } from "@/lib/quiz/labels";
import { countQuestions, getQuestionPool, getQuizCategories } from "@/lib/quiz/questions";
import { getQuizHistory, summarizeQuiz } from "@/lib/quiz/stats";

export const metadata: Metadata = { title: "クイズ" };

/** 再挑戦で一度に出題する最大数(問題数の選択肢の最大値) */
const MAX_REVIEW = Math.max(...QUESTION_COUNTS);

export default async function QuizPage() {
  const [categories, pool] = await Promise.all([getQuizCategories(), getQuestionPool()]);
  const counts = countQuestions(pool);

  return (
    <Container className="flex flex-col gap-14 py-14 md:py-20">
      <SectionHeading
        as="h1"
        eyebrow="Quiz"
        title="学びを、確かめる"
        description="覚えたことを問いに変えて、もう一度。答えるたびに、なぜその答えになるのかを解説します。"
      />

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section aria-labelledby="quiz-start" className="flex flex-col gap-8 rounded-card border border-line bg-paper p-6 md:p-9">
          <div className="flex flex-col gap-2">
            <h2 id="quiz-start" className="heading-serif text-xl text-coffee">
              条件を選んで始める
            </h2>
            <p className="text-sm text-ink-muted">
              全{counts.total}問から、条件に合う問題をランダムに出題します。4択問題と○×問題があります。
            </p>
          </div>

          {counts.total === 0 ? (
            <p className="text-sm text-ink-muted">
              問題を準備しています。しばらくしてから、もう一度お越しください。
            </p>
          ) : (
            <Form action="/quiz/play" className="flex flex-col gap-8">
              <ChoiceGroup legend="カテゴリ">
                <Chip name="category" value="" label="すべて" note={counts.total} defaultChecked />
                {categories.map((c) => (
                  <Chip key={c.slug} name="category" value={c.slug} label={c.name} note={counts.byCategory[c.id] ?? 0} />
                ))}
              </ChoiceGroup>
              <ChoiceGroup legend="難易度">
                <Chip name="difficulty" value="" label="すべて" defaultChecked />
                {DIFFICULTIES.map((d) => (
                  <Chip key={d.value} name="difficulty" value={d.value} label={d.label} note={d.description} />
                ))}
              </ChoiceGroup>
              <ChoiceGroup legend="問題数">
                {QUESTION_COUNTS.map((n) => (
                  <Chip key={n} name="count" value={String(n)} label={`${n}問`} defaultChecked={n === DEFAULT_QUESTION_COUNT} />
                ))}
              </ChoiceGroup>
              <p className="-mt-3 text-xs leading-relaxed text-ink-muted">
                条件に合う問題が選んだ数より少ないときは、ある分だけ出題します。
              </p>
              <div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-full bg-coffee px-8 py-3.5 text-[0.95rem] tracking-[0.14em] text-ivory transition-colors duration-300 hover:bg-coffee-deep"
                >
                  クイズを始める
                </button>
              </div>
            </Form>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <Suspense fallback={<div className="h-56 animate-pulse rounded-card border border-line bg-paper" aria-hidden />}>
            <MyQuizSummary />
          </Suspense>
          <section aria-labelledby="quiz-quick" className="flex flex-col gap-4 rounded-card border border-line p-6">
            <h2 id="quiz-quick" className="heading-serif text-lg text-coffee">
              すぐに始める
            </h2>
            <ul className="flex flex-col divide-y divide-line">
              <QuickLink href="/quiz/play?count=10" title="ランダムに10問" body="すべてのカテゴリ・難易度から" />
              <QuickLink href="/quiz/play?difficulty=beginner&count=5" title="初級を5問" body="はじめての方に" />
              <QuickLink href="/quiz/play?difficulty=advanced&count=10" title="上級に挑戦" body="数字や由来まで正確に" />
            </ul>
          </section>
        </div>
      </div>
    </Container>
  );
}

function ChoiceGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm tracking-[0.08em]">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({
  name,
  value,
  label,
  note,
  defaultChecked = false,
}: {
  name: string;
  value: string;
  label: string;
  note?: string | number;
  defaultChecked?: boolean;
}) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-ivory px-4 py-2 text-sm text-ink-muted transition-colors peer-checked:border-coffee peer-checked:bg-coffee peer-checked:text-ivory peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-coffee hover:border-coffee">
        {label}
        {note !== undefined ? <span className="text-xs opacity-75">{typeof note === "number" ? `${note}問` : note}</span> : null}
      </span>
    </label>
  );
}

function QuickLink({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <li>
      <Link href={href} className="group flex items-center justify-between gap-4 py-3.5">
        <span className="flex flex-col gap-0.5">
          <span className="text-[0.95rem] text-coffee">{title}</span>
          <span className="text-xs text-ink-muted">{body}</span>
        </span>
        <span aria-hidden className="text-coffee-soft transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </Link>
    </li>
  );
}

async function MyQuizSummary() {
  const history = await getQuizHistory();
  if (!history) {
    return (
      <section className="flex flex-col gap-4 rounded-card border border-line bg-cream/60 p-6">
        <p className="eyebrow">Your record</p>
        <p className="text-sm leading-[1.9]">
          ログインすると、回答の履歴と正答率、苦手なカテゴリが記録され、間違えた問題に再挑戦できるようになります。
          ログインしなくても、クイズはすべて遊べます。
        </p>
        <div>
          <ButtonLink href="/login?next=/quiz" variant="secondary">
            ログインする
          </ButtonLink>
        </div>
      </section>
    );
  }

  const [pool, categories] = await Promise.all([getQuestionPool(), getQuizCategories()]);
  const stats = summarizeQuiz(history, pool, categories);

  return (
    <section aria-labelledby="quiz-mine" className="flex flex-col gap-5 rounded-card border border-line bg-cream/60 p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="quiz-mine" className="heading-serif text-lg text-coffee">
          あなたの記録
        </h2>
        <Link href="/mypage/quiz" className="text-xs text-coffee underline underline-offset-4">
          くわしく見る
        </Link>
      </div>
      {stats.total === 0 ? (
        <p className="text-sm leading-[1.9] text-ink-muted">まだ回答の記録がありません。最初の一問から始めてみましょう。</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-ink-muted">正答率</dt>
              <dd className="font-display text-3xl text-coffee">
                {stats.rate}
                <span className="ml-0.5 text-base">%</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">回答した問題</dt>
              <dd className="font-display text-3xl text-coffee">
                {stats.total}
                <span className="ml-1 text-sm">問</span>
              </dd>
            </div>
          </dl>
          {stats.weakCategories.length > 0 ? (
            <p className="text-sm leading-[1.9]">
              苦手なカテゴリ:
              {stats.weakCategories.map((w, i) => (
                <span key={w.category.id}>
                  {i > 0 ? "、" : ""}
                  <Link href={`/quiz/play?category=${w.category.slug}`} className="text-coffee underline underline-offset-4">
                    {w.category.name}
                  </Link>
                  <span className="text-xs text-ink-muted">({percent(w.correct, w.total)}%)</span>
                </span>
              ))}
            </p>
          ) : null}
          {stats.reviewQuestionIds.length > 0 ? (
            <div>
              <ButtonLink href={`/quiz/play?review=1&count=${MAX_REVIEW}`} variant="secondary">
                間違えた問題に再挑戦({Math.min(stats.reviewQuestionIds.length, MAX_REVIEW)}問)
              </ButtonLink>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
