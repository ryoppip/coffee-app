import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FilterChip, RecordBreadcrumb } from "@/components/records/record-nav";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { BREWERS, brewerLabel, formatDuration, formatGrams, formatRatio, isBrewer } from "@/lib/records/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RecipeFavoriteButton } from "./favorite-button";

export const metadata: Metadata = { title: "抽出レシピ" };

export default function RecipesPage({ searchParams }: PageProps<"/mypage/recipes">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ label: "抽出レシピ" }]} />
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="Brewing recipes"
          title="抽出レシピ"
          description="粉量・湯量・湯温・注ぎ方を残して、理想の一杯への条件を探ります。抽出比率は自動で計算します。"
        />
        <ButtonLink href="/mypage/recipes/new">新しいレシピ</ButtonLink>
      </div>
      <Suspense fallback={<LoadingState label="レシピを読み込んでいます" />}>
        <RecipeList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function RecipeList({ searchParams }: Pick<PageProps<"/mypage/recipes">, "searchParams">) {
  const user = await requireUser("/mypage/recipes");
  const params = await searchParams;
  const brewerParam = first(params.brewer);
  const brewer = isBrewer(brewerParam) ? brewerParam : undefined;
  const favoritesOnly = first(params.fav) === "1";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  const { data, error } = await supabase
    .from("brewing_recipes")
    .select("id, name, bean_name, brewer, dose_g, water_g, water_temp_c, grind_size, total_time_seconds, brew_ratio, is_favorite, updated_at, pours:brewing_recipe_pours(count)")
    .eq("user_id", user.id)
    .order("is_favorite", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(`レシピの取得に失敗しました: ${error.message}`);
  const all = data;
  const recipes = all.filter((r) => (!brewer || r.brewer === brewer) && (!favoritesOnly || r.is_favorite));
  const usedBrewers = BREWERS.filter((b) => all.some((r) => r.brewer === b.value));

  const href = (next: { brewer?: string; fav?: boolean }) => {
    const sp = new URLSearchParams();
    if (next.brewer) sp.set("brewer", next.brewer);
    if (next.fav) sp.set("fav", "1");
    const s = sp.toString();
    return s ? `/mypage/recipes?${s}` : "/mypage/recipes";
  };

  return (
    <div className="flex flex-col gap-8">
      {params.deleted ? <Notice tone="success">レシピを削除しました。</Notice> : null}
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}

      {all.length > 0 ? (
        <div className="flex flex-col gap-3">
          <nav aria-label="抽出器具で絞り込む" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
            <ul className="flex gap-2 md:flex-wrap">
              <li>
                <FilterChip href={href({ fav: favoritesOnly })} active={!brewer}>
                  すべての器具
                </FilterChip>
              </li>
              {usedBrewers.map((b) => (
                <li key={b.value}>
                  <FilterChip href={href({ brewer: b.value, fav: favoritesOnly })} active={brewer === b.value}>
                    {b.label}
                  </FilterChip>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="text-sm text-ink-muted" aria-live="polite">
              {brewer ? `${brewerLabel(brewer)} のレシピ ` : "すべてのレシピ "}
              <span className="text-coffee">{recipes.length}件</span>
            </p>
            <FilterChip href={href({ brewer, fav: !favoritesOnly })} active={favoritesOnly}>
              ♥ お気に入りのみ
            </FilterChip>
          </div>
        </div>
      ) : null}

      {all.length === 0 ? (
        <EmptyState title="まだレシピはありません" action={<ButtonLink href="/mypage/recipes/new" variant="secondary">最初のレシピを残す</ButtonLink>}>
          いつもの淹れ方を、まずはそのまま記録してみましょう。条件を一つずつ変えると、味の違いが見えてきます。
        </EmptyState>
      ) : recipes.length === 0 ? (
        <EmptyState title="条件に合うレシピはありません" action={<Link href="/mypage/recipes" className="text-sm text-coffee underline underline-offset-4">すべてのレシピを見る</Link>} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => (
            <li key={r.id}>
              <article className="flex h-full flex-col gap-4 rounded-card border border-line bg-paper p-5 transition-colors duration-500 hover:border-coffee">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="font-mono text-[0.62rem] tracking-[0.16em] text-ink-muted uppercase">{brewerLabel(r.brewer)}</span>
                    <h2 className="heading-serif text-lg leading-snug text-coffee">
                      <Link href={`/mypage/recipes/${r.id}`} className="underline-offset-4 hover:underline">
                        {r.name}
                      </Link>
                    </h2>
                    {r.bean_name ? <p className="text-xs text-ink-muted">{r.bean_name}</p> : null}
                  </div>
                  <RecipeFavoriteButton recipeId={r.id} name={r.name} initial={r.is_favorite} compact />
                </div>
                <div className="flex items-end justify-between gap-3 border-t border-dashed border-line pt-4">
                  <div>
                    <p className="font-mono text-[0.6rem] tracking-[0.16em] text-ink-muted uppercase">Ratio</p>
                    <p className="font-display text-3xl leading-none text-coffee">{formatRatio(r.brew_ratio)}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-right text-xs text-ink-muted">
                    <dt>粉</dt>
                    <dd className="text-ink">{formatGrams(r.dose_g)}</dd>
                    <dt>湯</dt>
                    <dd className="text-ink">{formatGrams(r.water_g)}</dd>
                    <dt>湯温</dt>
                    <dd className="text-ink">{r.water_temp_c !== null ? `${Number(r.water_temp_c)}℃` : "—"}</dd>
                    <dt>時間</dt>
                    <dd className="text-ink">{formatDuration(r.total_time_seconds)}</dd>
                  </dl>
                </div>
                <p className="mt-auto text-xs text-ink-muted">
                  注湯 {r.pours[0]?.count ?? 0}回{r.grind_size ? ` ・ ${r.grind_size}` : ""}
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
