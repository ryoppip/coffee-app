import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { LoadingState } from "@/components/ui/spinner";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireUser } from "@/lib/auth/dal";
import { brewerLabel, formatDuration, formatGrams, formatRatio } from "@/lib/records/labels";
import { signedPhotoUrls } from "@/lib/records/photos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteRecipe, duplicateRecipe } from "../actions";
import { RecipeFavoriteButton } from "../favorite-button";

export const metadata: Metadata = { title: "抽出レシピ", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLUMNS =
  "id, name, bean_name, brewer, dose_g, water_g, water_temp_c, grind_size, bloom_seconds, total_time_seconds, brew_method, flavor_notes, comment, photo_path, is_favorite, source_recipe_id, brew_ratio, pours:brewing_recipe_pours(pour_index, water_g, start_seconds)";

export default function RecipeDetailPage({ params, searchParams }: PageProps<"/mypage/recipes/[id]">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState label="レシピを読み込んでいます" />}>
        <RecipeDetail params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

type Comparable = {
  brewer: string;
  dose_g: number;
  water_g: number;
  brew_ratio: number;
  water_temp_c: number | null;
  grind_size: string | null;
  bloom_seconds: number | null;
  total_time_seconds: number | null;
  pours: unknown[];
};

const PARAMS: readonly { label: string; show: (r: Comparable) => string }[] = [
  { label: "抽出器具", show: (r) => brewerLabel(r.brewer) },
  { label: "粉量", show: (r) => formatGrams(r.dose_g) },
  { label: "湯量", show: (r) => formatGrams(r.water_g) },
  { label: "抽出比率", show: (r) => formatRatio(r.brew_ratio) },
  { label: "湯温", show: (r) => (r.water_temp_c !== null ? `${Number(r.water_temp_c)}℃` : "—") },
  { label: "挽き目", show: (r) => r.grind_size ?? "—" },
  { label: "蒸らし", show: (r) => formatDuration(r.bloom_seconds) },
  { label: "抽出時間", show: (r) => formatDuration(r.total_time_seconds) },
  { label: "注湯回数", show: (r) => `${r.pours.length}回` },
];

async function RecipeDetail({ params, searchParams }: PageProps<"/mypage/recipes/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/recipes/${id}`);
  if (!UUID.test(id)) notFound();
  const { saved } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: recipe, error } = await supabase.from("brewing_recipes").select(COLUMNS).eq("id", id).eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`レシピの取得に失敗しました: ${error.message}`);
  if (!recipe) notFound();

  const [source, copies, photos] = await Promise.all([
    recipe.source_recipe_id
      ? supabase.from("brewing_recipes").select(COLUMNS).eq("id", recipe.source_recipe_id).eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("brewing_recipes").select("id, name, brew_ratio").eq("source_recipe_id", recipe.id).eq("user_id", user.id).order("created_at"),
    signedPhotoUrls(supabase, [recipe.photo_path]),
  ]);
  const photoUrl = recipe.photo_path ? photos.get(recipe.photo_path) : undefined;
  const original = source.data;
  const sorted = [...recipe.pours].sort((a, b) => a.pour_index - b.pour_index);
  // 注湯ごとの累計湯量(描画の前に計算しておく)
  const pours = sorted.map((p, i) => ({
    ...p,
    cumulative: Math.round(sorted.slice(0, i + 1).reduce((sum, q) => sum + Number(q.water_g), 0) * 10) / 10,
  }));

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/recipes", label: "抽出レシピ" }, { label: recipe.name }]} />
      {saved ? <Notice tone="success">レシピを保存しました。</Notice> : null}

      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">{brewerLabel(recipe.brewer)}</p>
          <h1 className="heading-serif text-[1.75rem] leading-snug text-coffee md:text-[2.2rem]">{recipe.name}</h1>
          {recipe.bean_name ? <p className="text-sm text-ink-muted">使用する豆:{recipe.bean_name}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <RecipeFavoriteButton recipeId={recipe.id} name={recipe.name} initial={recipe.is_favorite} />
          <form action={duplicateRecipe}>
            <input type="hidden" name="id" value={recipe.id} />
            <SubmitButton pendingLabel="複製しています" variant="secondary" size="md">
              複製して条件を変える
            </SubmitButton>
          </form>
          <ButtonLink href={`/mypage/recipes/${recipe.id}/edit`} variant="secondary">
            編集する
          </ButtonLink>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-8">
          {/* 主要な条件 */}
          <section aria-label="抽出条件" className="grid grid-cols-3 overflow-hidden rounded-card border border-coffee/20 bg-paper sm:grid-cols-4">
            <div className="col-span-3 flex flex-col justify-center gap-1 border-b border-coffee/10 bg-terracotta-soft/40 p-6 sm:col-span-1 sm:border-r sm:border-b-0">
              <span className="font-mono text-[0.6rem] tracking-[0.16em] text-ink-muted uppercase">Ratio</span>
              <span className="font-display text-4xl leading-none text-coffee">{formatRatio(recipe.brew_ratio)}</span>
            </div>
            {[
              ["粉量", formatGrams(recipe.dose_g)],
              ["湯量", formatGrams(recipe.water_g)],
              ["湯温", recipe.water_temp_c !== null ? `${Number(recipe.water_temp_c)}℃` : "—"],
            ].map(([label, value], i) => (
              <div key={label} className={`flex min-w-0 flex-col gap-1 p-4 sm:p-6 ${i > 0 ? "border-l border-coffee/10" : ""}`}>
                <span className="text-xs text-ink-muted">{label}</span>
                <span className="font-display text-xl text-coffee sm:text-2xl">{value}</span>
              </div>
            ))}
          </section>

          <dl className="border-t border-line">
            {[
              ["挽き目", recipe.grind_size ?? "—"],
              ["蒸らし時間", formatDuration(recipe.bloom_seconds)],
              ["抽出時間", formatDuration(recipe.total_time_seconds)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-line py-3 text-sm">
                <dt className="text-xs tracking-[0.1em] text-ink-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="pours-heading" className="flex flex-col gap-4">
            <h2 id="pours-heading" className="heading-serif text-lg text-coffee">
              注湯 <span className="font-display text-base text-ink-muted">{pours.length}回</span>
            </h2>
            {pours.length === 0 ? (
              <p className="text-sm text-ink-muted">注湯の記録はありません。</p>
            ) : (
              <div className="overflow-x-auto rounded-card border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="bg-cream text-xs tracking-[0.08em] text-ink-muted">
                    <tr>
                      <th className="px-4 py-2 font-normal">回</th>
                      <th className="px-4 py-2 font-normal">開始</th>
                      <th className="px-4 py-2 text-right font-normal">湯量</th>
                      <th className="px-4 py-2 text-right font-normal">累計</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pours.map((p) => {
                      return (
                        <tr key={p.pour_index} className="border-t border-line">
                          <td className="px-4 py-2 font-display text-coffee">{p.pour_index}</td>
                          <td className="px-4 py-2">{formatDuration(p.start_seconds)}</td>
                          <td className="px-4 py-2 text-right">{formatGrams(p.water_g)}</td>
                          <td className="px-4 py-2 text-right text-ink-muted">{formatGrams(p.cumulative)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {[
            ["抽出方法", recipe.brew_method],
            ["味の特徴", recipe.flavor_notes],
            ["コメント", recipe.comment],
          ].map(([label, text]) =>
            text ? (
              <section key={label} className="flex flex-col gap-2">
                <h2 className="heading-serif text-lg text-coffee">{label}</h2>
                <p className="leading-loose whitespace-pre-wrap">{text}</p>
              </section>
            ) : null,
          )}
        </div>

        <div className="flex flex-col gap-8">
          {photoUrl ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-cream">
              <Image src={photoUrl} alt={`${recipe.name}の写真`} fill unoptimized sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
          ) : null}

          {original ? (
            <section aria-labelledby="compare-heading" className="flex flex-col gap-4 rounded-card border border-line bg-paper p-5">
              <div className="flex flex-col gap-1">
                <p className="eyebrow">Compare</p>
                <h2 id="compare-heading" className="heading-serif text-lg text-coffee">
                  元のレシピとの違い
                </h2>
                <p className="text-xs text-ink-muted">
                  <Link href={`/mypage/recipes/${original.id}`} className="text-coffee underline underline-offset-4">
                    {original.name}
                  </Link>
                  から複製したレシピです。変えた条件に印を付けています。
                </p>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-ink-muted">
                  <tr>
                    <th className="py-1.5 font-normal">条件</th>
                    <th className="py-1.5 font-normal">元</th>
                    <th className="py-1.5 font-normal">このレシピ</th>
                  </tr>
                </thead>
                <tbody>
                  {PARAMS.map((p) => {
                    const a = p.show(original);
                    const b = p.show(recipe);
                    const changed = a !== b;
                    return (
                      <tr key={p.label} className="border-t border-line">
                        <td className="py-2 text-xs text-ink-muted">{p.label}</td>
                        <td className="py-2">{a}</td>
                        <td className={`py-2 ${changed ? "font-medium text-terracotta" : ""}`}>
                          {b}
                          {changed ? <span className="sr-only">(変更あり)</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          ) : null}

          {copies.data && copies.data.length > 0 ? (
            <section aria-labelledby="copies-heading" className="flex flex-col gap-3">
              <h2 id="copies-heading" className="heading-serif text-lg text-coffee">
                このレシピから作ったレシピ
              </h2>
              <ul className="flex flex-col gap-2">
                {copies.data.map((c) => (
                  <li key={c.id}>
                    <Link href={`/mypage/recipes/${c.id}`} className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-4 py-3 text-sm hover:border-coffee">
                      <span className="text-coffee">{c.name}</span>
                      <span className="font-display text-ink-muted">{formatRatio(c.brew_ratio)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-start gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/mypage/recipes" className={buttonClass("ghost", "md", "px-0 text-sm")}>
          ← レシピの一覧へ
        </Link>
        <form action={deleteRecipe}>
          <input type="hidden" name="id" value={recipe.id} />
          <ConfirmSubmitButton message="このレシピを削除します。元に戻せません。よろしいですか?" className="px-0 text-sm text-danger">
            このレシピを削除する
          </ConfirmSubmitButton>
        </form>
      </div>
    </>
  );
}
