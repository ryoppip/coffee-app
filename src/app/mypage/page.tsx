import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentProfile, requireUser } from "@/lib/auth/dal";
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

/** 記録機能。href のないものは準備中(実装済みになったら href を追加する) */
const RECORDS: readonly { title: string; en: string; body: string; href?: string }[] = [
  { title: "学習の記録", en: "Progress", body: "コースの達成率、学習履歴、学習済みの記事を確認できます。", href: "/mypage/learning" },
  { title: "クイズの記録", en: "Quiz", body: "正答率、苦手なカテゴリ、これまでの回答履歴を振り返れます。", href: "/mypage/quiz" },
  { title: "お気に入り", en: "Favorites", body: "保存した記事とお店を、まとめて見られます。", href: "/mypage/favorites" },
  { title: "テイスティングノート", en: "Tasting notes", body: "飲んだ珈琲の香りや味わいを5段階で記録します。", href: "/mypage/tasting" },
  { title: "抽出レシピ", en: "Brewing recipes", body: "粉量・湯量・湯温を残し、理想の一杯を探ります。", href: "/mypage/recipes" },
  { title: "焙煎ラボ", en: "Roasting lab", body: "焙煎の条件と結果を積み重ね、自分の焙煎を育てます。", href: "/mypage/roasting" },
];

async function MyPageContent() {
  const user = await requireUser("/mypage");
  const profile = await getCurrentProfile();
  // 名前が未設定(管理画面から作成したユーザーなど)のときは「さん」を付けずに呼びかける
  const greeting = profile?.display_name ? `${profile.display_name}さんの、珈琲の道` : "あなたの、珈琲の道";
  const joined = profile
    ? new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric" }).format(
        new Date(profile.created_at),
      )
    : null;

  return (
    <div className="flex flex-col gap-16 md:gap-20">
      <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="My page"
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

      <section aria-labelledby="records-heading" className="flex flex-col gap-8">
        <h2 id="records-heading" className="heading-serif text-xl text-coffee">
          あなたの記録
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {RECORDS.map((item) => {
            const inner = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="eyebrow text-sm">{item.en}</p>
                  {item.href ? (
                    <span aria-hidden="true" className="text-coffee-soft transition-transform duration-500 group-hover:translate-x-1">
                      →
                    </span>
                  ) : (
                    <span className="rounded-full bg-cream px-3 py-0.5 text-[0.7rem] tracking-[0.12em] text-ink-muted">準備中</span>
                  )}
                </div>
                <h3 className="heading-serif text-lg text-coffee">{item.title}</h3>
                <p className="text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </>
            );
            return (
              <li key={item.title}>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="group flex h-full flex-col gap-2 rounded-card border border-line bg-paper p-6 transition-colors duration-500 hover:border-beige-deep"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="flex h-full flex-col gap-2 rounded-card border border-line bg-paper/60 p-6">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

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
