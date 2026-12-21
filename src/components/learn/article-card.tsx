import Link from "next/link";
import type { ArticleSummary } from "@/lib/content/articles";
import { LevelBadge } from "./level-badge";

type ArticleCardProps = {
  article: ArticleSummary;
  learned?: boolean;
  favorite?: boolean;
  /** カテゴリ名を表示する */
  showCategory?: boolean;
};

export function ArticleCard({ article, learned = false, favorite = false, showCategory = true }: ArticleCardProps) {
  return (
    <Link
      href={`/learn/articles/${article.slug}`}
      className="group flex h-full flex-col gap-3 rounded-card border border-line bg-paper p-6 transition-colors duration-500 ease-calm hover:border-beige-deep"
    >
      <div className="flex flex-wrap items-center gap-2">
        {showCategory && article.category ? (
          <span className="text-xs tracking-[0.12em] text-olive">{article.category.name}</span>
        ) : null}
        <LevelBadge level={article.level} />
      </div>
      <h3 className="heading-serif text-[1.05rem] leading-relaxed text-coffee group-hover:text-coffee-deep">
        {article.title}
      </h3>
      <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">{article.summary}</p>
      <div className="mt-auto flex items-center gap-3 pt-2 text-xs text-ink-muted">
        <span>約{article.reading_minutes}分</span>
        {learned ? <span className="text-olive">✓ 学習済み</span> : null}
        {favorite ? <span className="text-coffee-soft">♡ お気に入り</span> : null}
      </div>
    </Link>
  );
}
