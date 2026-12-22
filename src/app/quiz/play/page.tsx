import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { type PlayQuestion, QuizSession, type SessionInfo } from "@/components/quiz/quiz-session";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentUser } from "@/lib/auth/dal";
import { difficultyLabel, isDifficulty, toQuestionCount } from "@/lib/quiz/labels";
import { getQuestionPool, getQuizCategories } from "@/lib/quiz/questions";
import { pickQuestions } from "@/lib/quiz/select";
import { getQuizHistory, summarizeQuiz } from "@/lib/quiz/stats";

export const metadata: Metadata = { title: "クイズに挑戦", robots: { index: false } };

export default function QuizPlayPage({ searchParams }: PageProps<"/quiz/play">) {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-12 md:py-16">
      <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
        <Link href="/quiz" className="hover:text-coffee">
          クイズ
        </Link>
        <span className="mx-2">/</span>
        <span>挑戦中</span>
      </nav>
      <Suspense fallback={<LoadingState label="問題を選んでいます" />}>
        <Play searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() || undefined;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Play({ searchParams }: Pick<PageProps<"/quiz/play">, "searchParams">) {
  const params = await searchParams;
  // 出題は毎回ランダムに選ぶため、リクエストごとに描画する
  await connection();

  const [pool, categories, user] = await Promise.all([getQuestionPool(), getQuizCategories(), getCurrentUser()]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const count = toQuestionCount(first(params.count));

  const review = first(params.review) === "1";
  const retryAttempt = first(params.retry);
  const category = categories.find((c) => c.slug === first(params.category));
  const difficultyParam = first(params.difficulty);
  const difficulty = isDifficulty(difficultyParam) ? difficultyParam : undefined;

  let questions;
  let session: SessionInfo;
  let label: string;

  if (review || retryAttempt) {
    if (!user) {
      return (
        <EmptyState
          title="ログインが必要です"
          action={<ButtonLink href={`/login?next=${encodeURIComponent("/mypage/quiz")}`}>ログインする</ButtonLink>}
        >
          間違えた問題への再挑戦は、回答の履歴をもとに出題します。ログインしてからお試しください。
        </EmptyState>
      );
    }
    const history = await getQuizHistory();
    let ids: string[] = [];
    if (history && review) {
      ids = summarizeQuiz(history, pool, categories).reviewQuestionIds;
      label = "苦手な問題に再挑戦";
    } else {
      ids =
        history && retryAttempt && UUID.test(retryAttempt)
          ? [...new Set(history.answers.filter((a) => a.attemptId === retryAttempt && !a.isCorrect).map((a) => a.questionId))]
          : [];
      label = "間違えた問題に再挑戦";
    }
    questions = pickQuestions(pool, { ids }, count);
    session = { mode: "retry", categoryId: null, difficulty: null };
    if (questions.length === 0) {
      return (
        <EmptyState title="再挑戦する問題はありません" action={<ButtonLink href="/quiz">新しいクイズを選ぶ</ButtonLink>}>
          最後に答えたときに間違えた問題は、いまはありません。新しい問題に挑戦してみましょう。
        </EmptyState>
      );
    }
  } else {
    questions = pickQuestions(pool, { categoryId: category?.id, difficulty }, count);
    session = {
      mode: category ? "category" : difficulty ? "difficulty" : "random",
      categoryId: category?.id ?? null,
      difficulty: difficulty ?? null,
    };
    label = [category?.name ?? "すべてのカテゴリ", difficultyLabel(difficulty) ?? "すべての難易度"].join(" ・ ");
    if (questions.length === 0) {
      return (
        <EmptyState title="条件に合う問題が見つかりませんでした" action={<ButtonLink href="/quiz">条件を選び直す</ButtonLink>}>
          カテゴリや難易度を変えて、もう一度お試しください。
        </EmptyState>
      );
    }
  }

  const playQuestions: PlayQuestion[] = questions.map((q) => ({ ...q, categoryName: categoryName.get(q.categoryId) ?? "" }));

  return (
    <>
      <h1 className="sr-only">クイズ:{label}</h1>
      {/* 「同じ条件で新しい問題に挑戦」で再描画されたら、key が変わって最初からになる */}
      <QuizSession
        key={crypto.randomUUID()}
        questions={playQuestions}
        session={session}
        label={label}
        signedIn={Boolean(user)}
      />
    </>
  );
}
