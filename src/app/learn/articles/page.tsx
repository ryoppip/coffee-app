import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/learn/article-card";
import { SearchForm } from "@/components/learn/search-form";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { type ArticleFilters, getCategories, searchArticles } from "@/lib/content/articles";
import { LEVELS, isLevel } from "@/lib/content/labels";
import { getLearningState } from "@/lib/learning/user-state";

export const metadata: Metadata = { title: "コーヒー図鑑" };

export default function ArticlesPage({ searchParams }: PageProps<"/learn/articles">) {
  return (
    <Container className="flex flex-col gap-12 py-14 md:py-20">
      <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
        <Link href="/learn" className="hover:text-coffee">
          学ぶ
        </Link>
        <span className="mx-2">/</span>
        <span>コーヒー図鑑</span>
      </nav>
      <SectionHeading as="h1" eyebrow="Encyclopedia" title="コーヒー図鑑" />
      <Suspense fallback={<LoadingState label="記事を探しています" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed.slice(0, 60) : undefined;
}

async function Results({ searchParams }: Pick<PageProps<"/learn/articles">, "searchParams">) {
  const params = await searchParams;
  const q = first(params.q);
  const categorySlug = first(params.category);
  const tag = first(params.tag);
  const levelNum = Number(first(params.level));
  const level = isLevel(levelNum) ? levelNum : undefined;

  const categories = await getCategories();
  const category = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;

  const filters: ArticleFilters = { q, categoryId: category?.id, level, tag };
  const [articles, state] = await Promise.all([searchArticles(filters), getLearningState()]);

  const active = [
    q ? `「${q}」` : null,
    category ? category.name : null,
    level ? LEVELS.find((l) => l.value === level)?.label : null,
    tag ? `#${tag}` : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-10">
      <div className="max-w-2xl">
        <SearchForm
          withFilters
          categories={categories}
          defaults={{ q, category: category?.slug, level: level ? String(level) : undefined, tag }}
        />
      </div>

      <nav aria-label="カテゴリ" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <ul className="flex gap-2 whitespace-nowrap md:flex-wrap">
          <li>
            <CategoryChip href="/learn/articles" active={!category} label="すべて" />
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <CategoryChip href={`/learn/articles?category=${c.slug}`} active={category?.slug === c.slug} label={c.name} />
            </li>
          ))}
        </ul>
      </nav>

      {category ? <p className="max-w-2xl text-sm leading-loose text-ink-muted">{category.description}</p> : null}

      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {active.length > 0 ? `${active.join(" ・ ")} の記事 ` : "すべての記事 "}
          <span className="text-coffee">{articles.length}件</span>
        </p>
        {active.length > 0 ? (
          <Link href="/learn/articles" className="text-xs text-coffee underline underline-offset-4">
            条件をクリア
          </Link>
        ) : null}
      </div>

      {articles.length === 0 ? (
        <EmptyState
          title="該当する記事が見つかりませんでした"
          action={
            <Link href="/learn/articles" className="text-sm text-coffee underline underline-offset-4">
              すべての記事を見る
            </Link>
          }
        >
          別のことばで探すか、条件を減らしてお試しください。
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <li key={a.id}>
              <ArticleCard
                article={a}
                showCategory={!category}
                learned={state?.learnedArticleIds.has(a.id)}
                favorite={state?.favoriteArticleIds.has(a.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CategoryChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-block rounded-full border px-4 py-1.5 text-xs tracking-[0.08em] transition-colors duration-300 ${
        active ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper text-ink-muted hover:border-beige-deep hover:text-coffee"
      }`}
    >
      {label}
    </Link>
  );
}
