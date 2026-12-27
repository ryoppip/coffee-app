"use client";

import Link from "next/link";
import { rememberQuizReturn } from "@/components/learn/back-to-quiz";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { type AnswerResult, answerQuestion, completeAttempt } from "@/app/quiz/actions";
import { ProgressBar } from "@/components/learn/progress-bar";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { difficultyLabel, percent } from "@/lib/quiz/labels";
import type { QuizQuestion } from "@/lib/quiz/questions";
import { shuffleOptions } from "@/lib/quiz/select";
import type { QuizDifficulty, QuizMode } from "@/types/database";

export type PlayQuestion = QuizQuestion & { categoryName: string };

export type SessionInfo = { mode: QuizMode; categoryId: string | null; difficulty: QuizDifficulty | null };

type Judged = Extract<AnswerResult, { ok: true }> & { selectedOptionId: string };

type Round = { questions: PlayQuestion[]; session: SessionInfo; label: string };

export function QuizSession({
  questions,
  session,
  label,
  signedIn,
}: {
  questions: PlayQuestion[];
  session: SessionInfo;
  label: string;
  signedIn: boolean;
}) {
  // 「間違えた問題に再挑戦」で新しいラウンドに切り替える
  const [round, setRound] = useState<Round>({ questions, session, label });
  const [roundKey, setRoundKey] = useState(0);

  const retryWrong = (wrong: PlayQuestion[]) => {
    setRound({
      questions: wrong.map((q) => ({ ...shuffleOptions(q), categoryName: q.categoryName })),
      session: { ...round.session, mode: "retry" },
      label: "間違えた問題に再挑戦",
    });
    setRoundKey((k) => k + 1);
  };

  return <QuizRound key={roundKey} round={round} signedIn={signedIn} onRetryWrong={retryWrong} />;
}

function QuizRound({
  round,
  signedIn,
  onRetryWrong,
}: {
  round: Round;
  signedIn: boolean;
  onRetryWrong: (wrong: PlayQuestion[]) => void;
}) {
  const { questions, session } = round;
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, Judged>>({});
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [notRecorded, setNotRecorded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingOption, setPendingOption] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [, startTransition] = useTransition();

  const question = questions[index];
  const judged = question ? results[question.id] : undefined;
  const isLast = index === questions.length - 1;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // 次の問題に進んだら問題文へ、答えたら解説へフォーカスを移す(キーボード・読み上げ利用者向け)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index]);
  useEffect(() => {
    if (judged) feedbackRef.current?.focus();
  }, [judged]);

  const choose = (optionId: string) => {
    if (!question || judged || pendingOption) return;
    setError(null);
    setPendingOption(optionId);
    startTransition(async () => {
      const res = await answerQuestion({
        questionId: question.id,
        optionId,
        attemptId,
        session: { ...session, total: questions.length },
      });
      setPendingOption(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.attemptId) setAttemptId(res.attemptId);
      if (res.notRecorded) setNotRecorded(true);
      setResults((prev) => ({ ...prev, [question.id]: { ...res, selectedOptionId: optionId } }));
    });
  };

  const next = () => {
    if (!isLast) {
      setIndex((i) => i + 1);
      return;
    }
    if (attemptId) startTransition(() => completeAttempt(attemptId));
    setFinished(true);
    window.scrollTo({ top: 0 });
  };

  if (finished) {
    return (
      <QuizResult
        round={round}
        results={results}
        signedIn={signedIn}
        notRecorded={notRecorded}
        onRetryWrong={onRetryWrong}
      />
    );
  }

  if (!question) return null;

  const progress = ((index + (judged ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4 text-xs tracking-[0.1em] text-ink-muted">
          <span>{round.label}</span>
          <span>
            <span className="font-display text-base text-coffee">{index + 1}</span> / {questions.length} 問
          </span>
        </div>
        <ProgressBar percent={progress} label="クイズの進み具合" />
      </div>

      <section aria-labelledby="quiz-question" className="flex flex-col gap-7 rounded-card border border-line bg-paper p-6 md:p-9">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <span className="rounded-full border border-line px-3 py-1">{question.categoryName}</span>
          <span className="rounded-full border border-line px-3 py-1">{difficultyLabel(question.difficulty)}</span>
          <span>{question.type === "true_false" ? "○×問題" : "4択問題"}</span>
        </div>
        <h2
          id="quiz-question"
          ref={headingRef}
          tabIndex={-1}
          className="heading-serif text-lg leading-[1.9] text-coffee focus:outline-none md:text-xl"
        >
          {question.question}
        </h2>

        <div
          role="group"
          aria-label="選択肢"
          className={question.type === "true_false" ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}
        >
          {question.options.map((option, i) => (
            <OptionButton
              key={option.id}
              option={option}
              index={i}
              trueFalse={question.type === "true_false"}
              judged={judged}
              pending={pendingOption === option.id}
              disabled={Boolean(judged) || pendingOption !== null}
              onChoose={choose}
            />
          ))}
        </div>

        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}

        {judged ? (
          <div ref={feedbackRef} tabIndex={-1} className="flex flex-col gap-5 focus:outline-none" aria-live="polite">
            <Feedback judged={judged} question={question} />
            <div className="flex justify-end">
              <button type="button" onClick={next} className={buttonClass("primary", "lg")}>
                {isLast ? "結果を見る" : "次の問題へ"}
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

const MC_MARKS = ["A", "B", "C", "D", "E", "F"];

function OptionButton({
  option,
  index,
  trueFalse,
  judged,
  pending,
  disabled,
  onChoose,
}: {
  option: { id: string; label: string };
  index: number;
  trueFalse: boolean;
  judged: Judged | undefined;
  pending: boolean;
  disabled: boolean;
  onChoose: (id: string) => void;
}) {
  const isCorrect = judged?.correctOptionId === option.id;
  const isChosenWrong = judged?.selectedOptionId === option.id && !judged.isCorrect;

  let tone = "border-line bg-ivory text-ink hover:border-coffee";
  if (judged) {
    if (isCorrect) tone = "border-olive bg-olive-soft/70 text-ink";
    else if (isChosenWrong) tone = "border-danger/60 bg-paper text-ink";
    else tone = "border-line bg-ivory text-ink-muted opacity-70";
  } else if (pending) {
    tone = "border-coffee bg-cream text-ink";
  }

  return (
    <button
      type="button"
      onClick={() => onChoose(option.id)}
      disabled={disabled}
      className={`flex min-h-14 items-center gap-4 rounded-card border px-5 py-3 text-left transition-colors duration-300 disabled:cursor-default ${tone} ${
        trueFalse ? "justify-center text-center" : ""
      }`}
    >
      {trueFalse ? (
        <span className="text-3xl leading-none">{option.label}</span>
      ) : (
        <>
          <span className="font-display w-5 shrink-0 text-lg text-coffee-soft">{MC_MARKS[index]}</span>
          <span className="flex-1 text-[0.95rem] leading-relaxed">{option.label}</span>
        </>
      )}
      {pending ? <Spinner className="h-4 w-4 shrink-0" /> : null}
      {judged && isCorrect ? <span className="shrink-0 text-sm text-olive">正解</span> : null}
      {judged && isChosenWrong ? <span className="shrink-0 text-sm text-danger">あなたの回答</span> : null}
    </button>
  );
}

function Feedback({ judged, question }: { judged: Judged; question: PlayQuestion }) {
  return (
    <div className={`rounded-card border-l-2 px-5 py-5 ${judged.isCorrect ? "border-olive bg-olive-soft/50" : "border-beige-deep bg-cream"}`}>
      <p className="heading-serif text-lg text-coffee">{judged.isCorrect ? "正解です" : "惜しい、不正解です"}</p>
      <p className="mt-3 text-[0.95rem] leading-[2]">{judged.explanation}</p>
      {question.article ? (
        <p className="mt-3 text-sm">
          <Link
            href={`/learn/articles/${question.article.slug}?from=quiz`}
            onClick={rememberQuizReturn}
            className="text-coffee underline decoration-beige-deep underline-offset-4 hover:decoration-coffee"
          >
            図鑑で読む:{question.article.title}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

const RESULT_MESSAGES: { min: number; text: string }[] = [
  { min: 100, text: "全問正解です。学んだことが、しっかり自分の言葉になっています。" },
  { min: 80, text: "よく身についています。間違えた問題の解説を読んで、仕上げましょう。" },
  { min: 50, text: "あと少しです。解説と図鑑の記事で、気になったところを振り返ってみましょう。" },
  { min: 0, text: "ここからが学びの始まりです。解説を読んで、もう一度挑戦してみましょう。" },
];

function QuizResult({
  round,
  results,
  signedIn,
  notRecorded,
  onRetryWrong,
}: {
  round: Round;
  results: Record<string, Judged>;
  signedIn: boolean;
  notRecorded: boolean;
  onRetryWrong: (wrong: PlayQuestion[]) => void;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const total = round.questions.length;
  const wrong = round.questions.filter((q) => !results[q.id]?.isCorrect);
  const correct = total - wrong.length;
  const rate = percent(correct, total) ?? 0;
  const message = RESULT_MESSAGES.find((m) => rate >= m.min)?.text ?? "";
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col items-center gap-5 rounded-card border border-line bg-paper px-6 py-12 text-center">
        <p className="eyebrow">結果</p>
        <h2 ref={headingRef} tabIndex={-1} className="heading-serif text-xl text-coffee focus:outline-none">
          {round.label}の結果
        </h2>
        <p className="text-ink-muted">
          <span className="font-display text-6xl text-coffee">{correct}</span>
          <span className="mx-2 text-lg">/</span>
          <span className="text-lg">{total} 問 正解</span>
        </p>
        <p className="text-sm tracking-[0.1em] text-ink-muted">正答率 {rate}%</p>
        <p className="max-w-md text-[0.95rem] leading-[2]">{message}</p>

        <div className="mt-2 flex flex-col items-center gap-3 sm:flex-row">
          {wrong.length > 0 ? (
            <button type="button" onClick={() => onRetryWrong(wrong)} className={buttonClass("primary")}>
              間違えた {wrong.length} 問に再挑戦
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            disabled={refreshing}
            className={buttonClass(wrong.length > 0 ? "secondary" : "primary")}
          >
            {refreshing ? <Spinner className="h-4 w-4" /> : null}
            同じ条件で新しい問題に挑戦
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <Link href="/quiz" className="text-coffee underline underline-offset-4">
            条件を選び直す
          </Link>
          {signedIn ? (
            <Link href="/mypage/quiz" className="text-coffee underline underline-offset-4">
              クイズの記録を見る
            </Link>
          ) : null}
        </div>
        {!signedIn ? (
          <p className="text-xs leading-relaxed text-ink-muted">
            <Link href="/login?next=/quiz" className="text-coffee underline underline-offset-4">
              ログイン
            </Link>
            すると、回答の履歴と正答率、苦手なカテゴリが記録されます。
          </p>
        ) : notRecorded ? (
          <p role="alert" className="text-xs text-danger">
            通信の都合で、一部の回答を記録できませんでした。
          </p>
        ) : null}
      </section>

      <section aria-labelledby="quiz-review" className="flex flex-col gap-5">
        <h2 id="quiz-review" className="heading-serif text-lg text-coffee">
          ふりかえり
        </h2>
        <ol className="flex flex-col gap-4">
          {round.questions.map((q, i) => {
            const r = results[q.id];
            const chosen = q.options.find((o) => o.id === r?.selectedOptionId)?.label;
            const answer = q.options.find((o) => o.id === r?.correctOptionId)?.label;
            return (
              <li key={q.id} className="rounded-card border border-line bg-paper p-5 md:p-6">
                <div className="flex items-start gap-4">
                  <div className="flex flex-1 flex-col gap-3">
                    <p className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      <span
                        className={`rounded-full px-2.5 py-0.5 tracking-[0.1em] ${
                          r?.isCorrect ? "bg-olive text-ivory" : "border border-danger/50 text-danger"
                        }`}
                      >
                        {r?.isCorrect ? "正解" : "不正解"}
                      </span>
                      第{i + 1}問 ・ {q.categoryName} ・ {difficultyLabel(q.difficulty)}
                    </p>
                    <p className="leading-[1.9]">{q.question}</p>
                    <dl className="grid gap-1 text-sm">
                      {!r?.isCorrect && chosen ? (
                        <div className="flex gap-2">
                          <dt className="shrink-0 text-ink-muted">あなたの回答</dt>
                          <dd>{chosen}</dd>
                        </div>
                      ) : null}
                      {answer ? (
                        <div className="flex gap-2">
                          <dt className="shrink-0 text-ink-muted">正解</dt>
                          <dd className="text-coffee">{answer}</dd>
                        </div>
                      ) : null}
                    </dl>
                    {r ? <p className="text-sm leading-[1.95] text-ink-muted">{r.explanation}</p> : null}
                    {q.article ? (
                      <Link
                        href={`/learn/articles/${q.article.slug}?from=quiz`}
                        onClick={rememberQuizReturn}
                        className="self-start text-sm text-coffee underline decoration-beige-deep underline-offset-4 hover:decoration-coffee"
                      >
                        図鑑で読む:{q.article.title}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
