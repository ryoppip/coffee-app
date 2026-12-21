import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { CoffeeArticleRow, CoffeeCategoryRow, Level } from "@/types/database";

/** 学習コンテンツ全体のキャッシュタグ。管理画面で更新したら updateTag で破棄する。 */
export const LEARNING_TAG = "learning";

export type Category = Pick<CoffeeCategoryRow, "id" | "slug" | "name" | "description" | "sort_order">;

export type ArticleSummary = Pick<
  CoffeeArticleRow,
  "id" | "slug" | "title" | "summary" | "level" | "reading_minutes" | "tags" | "cover_image_url" | "cover_image_alt"
> & { category: Pick<CoffeeCategoryRow, "slug" | "name"> | null };

export type Article = ArticleSummary & Pick<CoffeeArticleRow, "body" | "sources" | "category_id" | "updated_at">;

const SUMMARY_COLUMNS =
  "id, slug, title, summary, level, reading_minutes, tags, cover_image_url, cover_image_alt, category:coffee_categories(slug, name)";

function contentError(what: string, message: string): Error {
  return new Error(`${what}の取得に失敗しました: ${message}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("coffee_categories")
    .select("id, slug, name, description, sort_order")
    .order("sort_order");
  if (error) throw contentError("カテゴリ", error.message);
  return data;
}

/** カテゴリごとの公開記事数 */
export async function getArticleCountsByCategory(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return {};
  const { data, error } = await supabase.from("coffee_articles").select("category_id");
  if (error) throw contentError("記事数", error.message);
  const counts: Record<string, number> = {};
  for (const row of data) counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
  return counts;
}

export type ArticleFilters = {
  q?: string;
  categoryId?: string;
  level?: Level;
  tag?: string;
};

/** ILIKE のワイルドカードとして解釈される文字をエスケープする */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function searchArticles(filters: ArticleFilters): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  let query = supabase.from("coffee_articles").select(SUMMARY_COLUMNS);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.level) query = query.eq("level", filters.level);
  if (filters.tag) query = query.contains("tags", [filters.tag]);
  if (filters.q) {
    // 空白区切りの語をすべて含む記事(AND 検索)
    for (const word of filters.q.split(/\s+/).filter(Boolean).slice(0, 5)) {
      query = query.ilike("search_text", `%${escapeLike(word)}%`);
    }
  }

  const { data, error } = await query.order("level").order("published_at").limit(100);
  if (error) throw contentError("記事", error.message);
  return data;
}

/** 入門向けのおすすめ記事(ホーム・学ぶトップ用) */
export async function getFeaturedArticles(limit: number): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("coffee_articles")
    .select(SUMMARY_COLUMNS)
    .eq("level", 1)
    .order("published_at")
    .limit(limit);
  if (error) throw contentError("おすすめ記事", error.message);
  return data;
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("coffee_articles")
    .select(`${SUMMARY_COLUMNS}, body, sources, category_id, updated_at`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw contentError("記事", error.message);
  return data;
}

export async function getArticlesByIds(ids: readonly string[]): Promise<ArticleSummary[]> {
  if (ids.length === 0) return [];
  return getArticlesByIdsCached([...ids].sort());
}

async function getArticlesByIdsCached(ids: string[]): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("coffee_articles").select(SUMMARY_COLUMNS).in("id", ids);
  if (error) throw contentError("記事", error.message);
  return data;
}

/**
 * 関連記事:編集者が選んだものを優先し、足りなければ同じタグ → 同じカテゴリの順で補う。
 */
export type ArticleKey = Pick<Article, "id" | "category_id" | "tags" | "level">;

export function articleKey(a: Article): ArticleKey {
  return { id: a.id, category_id: a.category_id, tags: a.tags, level: a.level };
}

export async function getRelatedArticles(article: ArticleKey, limit = 3): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  const result: ArticleSummary[] = [];
  const seen = new Set<string>([article.id]);
  const push = (items: ArticleSummary[]) => {
    for (const item of items) {
      if (result.length >= limit) return;
      if (!seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
  };

  const { data: relations, error: relError } = await supabase
    .from("coffee_article_relations")
    .select("related_article_id, sort_order")
    .eq("article_id", article.id)
    .order("sort_order");
  if (relError) throw contentError("関連記事", relError.message);
  if (relations.length > 0) {
    const curated = await getArticlesByIdsCached(relations.map((r) => r.related_article_id).sort());
    const order = new Map(relations.map((r, i) => [r.related_article_id, i]));
    push(curated.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
  }

  if (result.length < limit && article.tags.length > 0) {
    const { data, error } = await supabase
      .from("coffee_articles")
      .select(SUMMARY_COLUMNS)
      .overlaps("tags", article.tags)
      .neq("id", article.id)
      .order("level")
      .limit(limit + 3);
    if (error) throw contentError("関連記事", error.message);
    push(data);
  }

  if (result.length < limit) {
    const { data, error } = await supabase
      .from("coffee_articles")
      .select(SUMMARY_COLUMNS)
      .eq("category_id", article.category_id)
      .neq("id", article.id)
      .order("level")
      .limit(limit + 3);
    if (error) throw contentError("関連記事", error.message);
    push(data);
  }

  return result;
}

/** 次に読むとよい記事:同じカテゴリで一段上のレベル(段階的な導線) */
export async function getNextLevelArticles(article: ArticleKey, limit = 2): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("coffee_articles")
    .select(SUMMARY_COLUMNS)
    .eq("category_id", article.category_id)
    .gt("level", article.level)
    .order("level")
    .limit(limit);
  if (error) throw contentError("記事", error.message);
  return data;
}

/** タグ一覧(出現数の多い順) */
export async function getPopularTags(limit = 24): Promise<{ tag: string; count: number }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEARNING_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("coffee_articles").select("tags");
  if (error) throw contentError("タグ", error.message);
  const counts = new Map<string, number>();
  for (const row of data) for (const t of row.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "ja"))
    .slice(0, limit);
}
