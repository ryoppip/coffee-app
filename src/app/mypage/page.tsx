import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { ProgressBar } from "@/components/learn/progress-bar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentProfile, requireUser } from "@/lib/auth/dal";
import { type MyPageSummary, type RecentRecord, getMyPageSummary } from "@/lib/mypage/summary";
import { formatDate } from "@/lib/records/labels";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "マイページ" };

export default function MyPage() {
  return (
    <Container className="py-14 md:py-20">
      <Suspense fallback={<LoadingState label="マイページを読み込んでいます" />}>
        <MyPageContent />
      </Suspense>
    </Container>
  );
}

async function MyPageContent() {
  const user = await requireUser("/mypage");
  const profile = await getCurrentProfile();
  const summary = await getMyPageSummary(user.id, profile?.created_at ?? null);
  // 名前が未設定(管理画面から作成したユーザーなど)のときは「さん」を付けずに呼びかける
  const greeting = profile?.display_name ? `${profile.display_name}さんの、珈琲の道` : "あなたの、珈琲の道";
  const startedAt = profile ? new Date(profile.created_at) : null;
  const joined = startedAt ? new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Tokyo" }).format(startedAt) : null;
  const days = summary.days;
  const r = summary.records;
  const totalRecords = r.tasting + r.recipes + r.roasts;

  return (
    <div className="flex flex-col gap-16 md:gap-20">
      <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="マイページ"
          title={greeting}
          description="学んだこと、味わったこと、試したこと。積み重ねた時間が、ここに残っていきます。"
        />
        <div className="flex items-center gap-6">
          {profile?.role === "admin" ? (
            <Link href="/admin/articles" className="text-sm text-coffee underline underline-offset-4">
              管理画面
            </Link>
          ) : null}
          <form action={logout}>
            <Button type="submit" variant="ghost" className="px-0 text-sm">
              ログアウト
            </Button>
          </form>
        </div>
      </section>

      {/* これまでの道のり */}
      <section aria-labelledby="journey-heading" className="relative overflow-hidden rounded-card bg-coffee-deep px-6 py-8 text-ivory md:px-10 md:py-10">
        <div aria-hidden="true" className="bg-contour-light absolute inset-0" />
        <div className="relative flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <p className="eyebrow">これまでの道のり</p>
            <h2 id="journey-heading" className="heading-serif text-xl text-ivory md:text-2xl">
              {days ? `珈琲の道を歩きはじめて、${days}日目。` : "あなたの珈琲の道"}
            </h2>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
            <JourneyStat label="学んだレッスン" value={summary.learning.completedLessons} unit="レッスン" />
            <JourneyStat label="答えた問題" value={summary.quiz.answered} unit="問" />
            <JourneyStat label="残した記録" value={totalRecords} unit="件" />
            <JourneyStat label="お気に入り" value={summary.favorites.articles + summary.favorites.cafes} unit="件" />
          </dl>
        </div>
      </section>

      <section aria-labelledby="records-heading" className="flex flex-col gap-8">
        <h2 id="records-heading" className="heading-serif text-xl text-coffee">
          あなたの記録
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <RecordCard href="/mypage/learning" tag="学ぶ" title="学習の記録" summary={<LearningFigure s={summary} />}>
            コースの達成率、学習履歴、学習済みの記事を確認できます。
          </RecordCard>
          <RecordCard
            href="/mypage/quiz"
            tag="確かめる"
            title="クイズの記録"
            summary={
              summary.quiz.rate === null ? (
                <Figure value="—" note="まだ回答していません" />
              ) : (
                <Figure value={`${summary.quiz.rate}`} unit="%" note={`正答率(${summary.quiz.answered}問に回答)`} />
              )
            }
          >
            正答率、苦手なカテゴリ、これまでの回答履歴を振り返れます。
          </RecordCard>
          <RecordCard
            href="/mypage/favorites"
            tag="保存"
            title="お気に入り"
            summary={<Figure value={`${summary.favorites.articles}`} unit="記事" extra={`${summary.favorites.cafes}`} extraUnit="店" note="保存した記事とお店" />}
          >
            保存した記事とお店を、まとめて見られます。
          </RecordCard>
          <RecordCard href="/mypage/tasting" tag="味わう" title="テイスティングノート" summary={<Figure value={`${r.tasting}`} unit="杯" note="記録した一杯" />}>
            飲んだ珈琲の香りや味わいを5段階で記録します。
          </RecordCard>
          <RecordCard
            href="/mypage/recipes"
            tag="淹れる"
            title="抽出レシピ"
            summary={<Figure value={`${r.recipes}`} unit="件" note={r.favoriteRecipes > 0 ? `うちお気に入り ${r.favoriteRecipes}件` : "残したレシピ"} />}
          >
            粉量・湯量・湯温を残し、理想の一杯を探ります。
          </RecordCard>
          <RecordCard
            href="/mypage/roasting"
            tag="焼く"
            title="焙煎ラボ"
            summary={<Figure value={`${r.roasts}`} unit="回" note={r.beans > 0 ? `${r.beans}種類の豆を焙煎` : "焙煎した回数"} />}
          >
            焙煎の条件と結果を積み重ね、自分の焙煎を育てます。
          </RecordCard>
        </ul>
      </section>

      <RecentSection recent={summary.recent} />

      <section aria-labelledby="profile-heading" className="grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-16">
        <div className="flex flex-col gap-4">
          <h2 id="profile-heading" className="heading-serif text-xl text-coffee">
            プロフィール
          </h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-ink-muted">メールアドレス</dt>
              <dd className="break-all">{user.email ?? "—"}</dd>
            </div>
            {joined ? (
              <div>
                <dt className="text-ink-muted">はじめた日</dt>
                <dd>{joined}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        <ProfileForm displayName={profile?.display_name ?? ""} bio={profile?.bio ?? ""} />
      </section>
    </div>
  );
}

function JourneyStat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="flex flex-col gap-1 border-l border-terracotta/60 pl-4">
      <dt className="text-xs tracking-[0.1em] text-beige">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="font-display text-4xl leading-none text-ivory md:text-5xl">{value}</span>
        <span className="text-xs text-beige">{unit}</span>
      </dd>
    </div>
  );
}

function Figure({ value, unit, extra, extraUnit, note }: { value: string; unit?: string; extra?: string; extraUnit?: string; note: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-3xl leading-none text-coffee sm:text-4xl">{value}</span>
        {unit ? <span className="text-xs text-ink-muted">{unit}</span> : null}
        {extra ? (
          <>
            <span className="font-display ml-2 text-3xl leading-none text-coffee sm:ml-3 sm:text-4xl">{extra}</span>
            <span className="text-xs text-ink-muted">{extraUnit}</span>
          </>
        ) : null}
      </p>
      <p className="text-xs text-ink-muted">{note}</p>
    </div>
  );
}

function LearningFigure({ s }: { s: MyPageSummary }) {
  const l = s.learning;
  return (
    <div className="flex flex-col gap-2">
      <Figure value={`${l.completedLessons}`} unit={`/ ${l.totalLessons} レッスン`} note={`学習済みの記事 ${l.learnedArticles}本${l.completedCourses > 0 ? `・修了したコース ${l.completedCourses}` : ""}`} />
      <ProgressBar percent={l.percent} label="すべてのレッスンのうち、完了した割合" />
    </div>
  );
}

/** 狭い画面で使う短い見出し(2列に並べても1行に収まるように) */
const SHORT_TITLE: Record<string, string> = {
  学習の記録: "学習",
  クイズの記録: "クイズ",
  テイスティングノート: "テイスティング",
  抽出レシピ: "レシピ",
  焙煎ラボ: "焙煎",
};

function RecordCard({ href, tag, title, summary, children }: { href: string; tag: string; title: string; summary: ReactNode; children: ReactNode }) {
  const short = SHORT_TITLE[title] ?? title;
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full flex-col gap-3 rounded-card border border-line bg-paper p-4 transition-colors duration-500 hover:border-beige-deep sm:gap-4 sm:p-6"
      >
        <p className="eyebrow hidden text-sm sm:inline-flex">{tag}</p>
        <div className="flex items-center justify-between gap-2">
          <h3 className="heading-serif text-[0.85rem] whitespace-nowrap text-coffee min-[380px]:text-[0.95rem] sm:text-lg">
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{title}</span>
          </h3>
          <span aria-hidden="true" className="hidden text-coffee-soft transition-transform duration-500 group-hover:translate-x-1 min-[380px]:inline">
            →
          </span>
        </div>
        {summary}
        {/* 狭い画面では数字を一目で見られるよう、説明は省く */}
        <p className="mt-auto hidden border-t border-line pt-3 text-sm leading-relaxed text-ink-muted sm:block">{children}</p>
      </Link>
    </li>
  );
}

const RECENT_KIND: Record<RecentRecord["kind"], { label: string; href: (id: string) => string; dateLabel: string }> = {
  tasting: { label: "テイスティング", href: (id) => `/mypage/tasting/${id}`, dateLabel: "飲んだ日" },
  recipe: { label: "抽出レシピ", href: (id) => `/mypage/recipes/${id}`, dateLabel: "登録日" },
  roast: { label: "焙煎", href: (id) => `/mypage/roasting/${id}`, dateLabel: "焙煎日" },
};

function RecentSection({ recent }: { recent: RecentRecord[] }) {
  return (
    <section aria-labelledby="recent-heading" className="flex flex-col gap-6">
      <h2 id="recent-heading" className="heading-serif text-xl text-coffee">
        最近の記録
      </h2>
      {recent.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-coffee/30 bg-paper/60 p-6 text-sm text-ink-muted md:flex-row md:items-center md:justify-between">
          <p>まだ記録はありません。今日の一杯から、道のりを残しはじめましょう。</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/mypage/tasting/new" size="md">
              一杯を記録する
            </ButtonLink>
            <ButtonLink href="/mypage/recipes/new" size="md" variant="secondary">
              レシピを残す
            </ButtonLink>
          </div>
        </div>
      ) : (
        <ol className="flex flex-col border-t border-line">
          {recent.map((item) => {
            const k = RECENT_KIND[item.kind];
            return (
              <li key={`${item.kind}-${item.id}`}>
                <Link href={k.href(item.id)} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line py-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
                  <span className="text-xs tracking-[0.1em] text-terracotta">{k.label}</span>
                  <span className="col-span-2 row-start-2 truncate text-coffee group-hover:underline group-hover:underline-offset-4 sm:col-span-1 sm:row-start-auto">{item.title}</span>
                  <span className="col-start-2 row-start-1 text-xs text-ink-muted sm:col-start-auto sm:row-start-auto">
                    {k.dateLabel} {formatDate(item.date)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
