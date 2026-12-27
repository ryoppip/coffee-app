import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/content/markdown";
import { ArticleCard } from "@/components/learn/article-card";
import { BackToQuiz } from "@/components/learn/back-to-quiz";
import { LevelBadge } from "@/components/learn/level-badge";
import { MarkToggle } from "@/components/learn/mark-toggle";
import { TagList } from "@/components/learn/tag-list";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/spinner";
import {
  type Article,
  type ArticleSummary,
  articleKey,
  getArticleBySlug,
  getNextLevelArticles,
  getRelatedArticles,
} from "@/lib/content/articles";
import { getLearningState } from "@/lib/learning/user-state";

export async function generateMetadata({ params }: PageProps<"/learn/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "記事が見つかりません" };
  return { title: article.title, description: article.summary };
}

export default function ArticlePage({ params, searchParams }: PageProps<"/learn/articles/[slug]">) {
  return (
    <Suspense fallback={<LoadingState label="記事を読み込んでいます" />}>
      <ArticleContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

/** クイズの解説から来たとき(?from=quiz)だけ、クイズに戻るボタンを出す */
async function QuizReturn({
  searchParams,
  position,
}: Pick<PageProps<"/learn/articles/[slug]">, "searchParams"> & { position: "top" | "bottom" }) {
  const { from } = await searchParams;
  if (from !== "quiz") return null;
  if (position === "top") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-cream/70 px-5 py-4">
        <BackToQuiz />
        <p className="text-xs leading-relaxed text-ink-muted">読み終えたら、答えていた問題の解説に戻れます。</p>
      </div>
    );
  }
  return (
    <div className="flex justify-center">
      <BackToQuiz />
    </div>
  );
}

async function ArticleContent({
  params,
  searchParams,
}: Pick<PageProps<"/learn/articles/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const key = articleKey(article);
  const [relatedAll, nextLevel] = await Promise.all([getRelatedArticles(key), getNextLevelArticles(key)]);
  // 「もう一歩、深く」に出す記事は「あわせて読みたい」から除き、同じ記事が二度並ばないようにする
  const nextIds = new Set(nextLevel.map((a) => a.id));
  const related = relatedAll.filter((a) => !nextIds.has(a.id));

  return (
    <article className="py-14 md:py-20">
      <Container width="narrow" className="flex flex-col gap-8">
        <Suspense fallback={null}>
          <QuizReturn searchParams={searchParams} position="top" />
        </Suspense>
        <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
          <Link href="/learn" className="hover:text-coffee">
            学ぶ
          </Link>
          <span className="mx-2">/</span>
          {article.category ? (
            <Link href={`/learn/articles?category=${article.category.slug}`} className="hover:text-coffee">
              {article.category.name}
            </Link>
          ) : (
            <Link href="/learn/articles" className="hover:text-coffee">
              コーヒー図鑑
            </Link>
          )}
        </nav>

        <header className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <LevelBadge level={article.level} />
            <span className="text-xs text-ink-muted">読了の目安 約{article.reading_minutes}分</span>
          </div>
          <h1 className="heading-serif text-2xl leading-[1.7] text-coffee md:text-[1.9rem]">{article.title}</h1>
          {article.summary ? <p className="text-[0.95rem] leading-loose text-ink-muted">{article.summary}</p> : null}
          <TagList tags={article.tags} />
          <Suspense fallback={<div className="h-9" />}>
            <ArticleMarks article={article} />
          </Suspense>
        </header>

        {article.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={article.cover_image_url} alt={article.cover_image_alt ?? ""} className="w-full rounded-card" />
        ) : null}

        <div className="border-t border-line pt-8">
          <Markdown>{article.body}</Markdown>
        </div>

        {article.sources.length > 0 ? (
          <section aria-labelledby="sources-heading" className="rounded-card bg-cream/70 px-6 py-5">
            <h2 id="sources-heading" className="mb-2 text-xs tracking-[0.16em] text-ink-muted">
              参考にした資料
            </h2>
            <ul className="flex flex-col gap-1 text-xs leading-relaxed text-ink-muted">
              {article.sources.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <Suspense fallback={null}>
          <ArticleMarks article={article} footer />
        </Suspense>
        <Suspense fallback={null}>
          <QuizReturn searchParams={searchParams} position="bottom" />
        </Suspense>
      </Container>

      {nextLevel.length > 0 || related.length > 0 ? (
        <Container className="mt-20 flex flex-col gap-14">
          {nextLevel.length > 0 ? (
            <ArticleGroup eyebrow="次の一歩" title="もう一歩、深く" articles={nextLevel} />
          ) : null}
          {related.length > 0 ? <ArticleGroup eyebrow="関連する記事" title="あわせて読みたい" articles={related} /> : null}
        </Container>
      ) : null}
    </article>
  );
}

async function ArticleMarks({ article, footer = false }: { article: Article; footer?: boolean }) {
  const state = await getLearningState();
  const signedIn = state !== null;
  if (footer) {
    return (
      <div className="flex flex-col items-center gap-4 border-t border-line pt-10 text-center">
        <p className="text-sm text-ink-muted">読み終えたら、記録しておきましょう。</p>
        <MarkToggle key={`learned-${state?.learnedArticleIds.has(article.id) ?? false}`} kind="learned" articleId={article.id} initial={state?.learnedArticleIds.has(article.id) ?? false} signedIn={signedIn} />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <MarkToggle key={`favorite-${state?.favoriteArticleIds.has(article.id) ?? false}`} kind="favorite" articleId={article.id} initial={state?.favoriteArticleIds.has(article.id) ?? false} signedIn={signedIn} />
      <MarkToggle key={`learned-${state?.learnedArticleIds.has(article.id) ?? false}`} kind="learned" articleId={article.id} initial={state?.learnedArticleIds.has(article.id) ?? false} signedIn={signedIn} />
    </div>
  );
}

function ArticleGroup({ eyebrow, title, articles }: { eyebrow: string; title: string; articles: ArticleSummary[] }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="eyebrow text-sm">{eyebrow}</p>
        <h2 className="heading-serif text-xl text-coffee">{title}</h2>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <li key={a.id}>
            <ArticleCard article={a} />
          </li>
        ))}
      </ul>
    </section>
  );
}
