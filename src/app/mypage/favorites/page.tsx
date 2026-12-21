import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/learn/article-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { getArticlesByIds } from "@/lib/content/articles";
import { getLearningState } from "@/lib/learning/user-state";

export const metadata: Metadata = { title: "お気に入り" };

export default function FavoritesPage() {
  return (
    <Container className="flex flex-col gap-12 py-14 md:py-20">
      <Link href="/mypage" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← マイページ
      </Link>
      <SectionHeading as="h1" eyebrow="Favorites" title="お気に入り" description="あとで読み返したい記事を、ここにまとめています。" />
      <Suspense fallback={<LoadingState label="お気に入りを読み込んでいます" />}>
        <FavoritesContent />
      </Suspense>
    </Container>
  );
}

async function FavoritesContent() {
  await requireUser("/mypage/favorites");
  const state = await getLearningState();
  const articles = state ? await getArticlesByIds([...state.favoriteArticleIds]) : [];

  return (
    <div className="flex flex-col gap-16">
      <section aria-labelledby="fav-articles" className="flex flex-col gap-6">
        <h2 id="fav-articles" className="heading-serif text-xl text-coffee">
          記事
        </h2>
        {articles.length === 0 ? (
          <EmptyState title="お気に入りの記事はまだありません" action={<ButtonLink href="/learn/articles" variant="secondary">図鑑を開く</ButtonLink>}>
            記事の「お気に入りに追加」を押すと、ここに並びます。
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} favorite learned={state?.learnedArticleIds.has(a.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="fav-cafes" className="flex flex-col gap-4">
        <h2 id="fav-cafes" className="heading-serif text-xl text-coffee">
          お店
        </h2>
        <p className="text-sm text-ink-muted">カフェ・ロースターのお気に入りは、店舗検索の公開にあわせて使えるようになります(準備中)。</p>
      </section>
    </div>
  );
}
