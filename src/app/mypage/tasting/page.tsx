import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { FilterChip, RecordBreadcrumb } from "@/components/records/record-nav";
import { OverallBadge, ScoreMeter } from "@/components/records/score";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { TASTE_SCORES, formatDate, roastLevelLabel } from "@/lib/records/labels";
import { signedPhotoUrls } from "@/lib/records/photos";
import { escapeLike } from "@/lib/records/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "テイスティングノート" };

export default function TastingListPage({ searchParams }: PageProps<"/mypage/tasting">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ label: "テイスティングノート" }]} />
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="Tasting notes"
          title="テイスティングノート"
          description="飲んだ一杯の香りや味わいを、5段階で残していきます。積み重ねるほど、自分の好みが見えてきます。"
        />
        <ButtonLink href="/mypage/tasting/new">新しく記録する</ButtonLink>
      </div>
      <Suspense fallback={<LoadingState label="記録を読み込んでいます" />}>
        <TastingList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const t = v?.trim();
  return t ? t.slice(0, 60) : undefined;
}

async function TastingList({ searchParams }: Pick<PageProps<"/mypage/tasting">, "searchParams">) {
  const user = await requireUser("/mypage/tasting");
  const params = await searchParams;
  const q = first(params.q);
  const sort = first(params.sort) === "rating" ? "rating" : "date";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  let query = supabase
    .from("tasting_notes")
    .select("id, coffee_name, country, region, process, roast_level, shop_name, tasted_on, photo_path, overall_score, aroma_score, acidity_score, bitterness_score, sweetness_score, body_score, aftertaste_score")
    .eq("user_id", user.id);
  for (const word of q?.split(/\s+/).filter(Boolean).slice(0, 5) ?? []) query = query.ilike("search_text", `%${escapeLike(word)}%`);
  query =
    sort === "rating"
      ? query.order("overall_score", { ascending: false, nullsFirst: false }).order("tasted_on", { ascending: false })
      : query.order("tasted_on", { ascending: false }).order("created_at", { ascending: false });
  const { data, error } = await query.limit(200);
  if (error) throw new Error(`テイスティングノートの取得に失敗しました: ${error.message}`);
  const notes = data;
  const photos = await signedPhotoUrls(supabase, notes.map((n) => n.photo_path));

  const href = (next: { q?: string; sort?: string }) => {
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.sort && next.sort !== "date") sp.set("sort", next.sort);
    const s = sp.toString();
    return s ? `/mypage/tasting?${s}` : "/mypage/tasting";
  };

  return (
    <div className="flex flex-col gap-10">
      {params.deleted ? <Notice tone="success">記録を削除しました。</Notice> : null}
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}

      {!q ? <TasteProfile notes={notes} /> : null}

      <div className="flex flex-col gap-4">
        <Form action="/mypage/tasting" role="search" className="flex max-w-2xl gap-2">
          <label htmlFor="q" className="sr-only">
            キーワード
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={60}
            placeholder="コーヒー名・産地・品種・お店・メモで探す"
            className="min-w-0 flex-1 rounded-md border border-line bg-paper px-5 py-3 text-[0.95rem] placeholder:text-ink-muted/60 focus:border-coffee focus:outline-none"
          />
          {sort !== "date" ? <input type="hidden" name="sort" value={sort} /> : null}
          <button type="submit" className="shrink-0 rounded-md bg-coffee px-6 text-sm tracking-[0.12em] text-ivory transition-colors hover:bg-coffee-deep">
            探す
          </button>
        </Form>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <p className="text-sm text-ink-muted" aria-live="polite">
            {q ? `「${q}」の記録 ` : "すべての記録 "}
            <span className="text-coffee">{notes.length}件</span>
            {q ? (
              <Link href={href({ sort })} className="ml-3 text-xs text-coffee underline underline-offset-4">
                条件をクリア
              </Link>
            ) : null}
          </p>
          <div className="flex gap-2" aria-label="並び替え">
            <FilterChip href={href({ q, sort: "date" })} active={sort === "date"}>
              新しい順
            </FilterChip>
            <FilterChip href={href({ q, sort: "rating" })} active={sort === "rating"}>
              評価の高い順
            </FilterChip>
          </div>
        </div>
      </div>

      {notes.length === 0 ? (
        q ? (
          <EmptyState title="該当する記録が見つかりませんでした" action={<Link href={href({ sort })} className="text-sm text-coffee underline underline-offset-4">すべての記録を見る</Link>}>
            別のことばでお試しください。
          </EmptyState>
        ) : (
          <EmptyState title="まだ記録はありません" action={<ButtonLink href="/mypage/tasting/new" variant="secondary">最初の一杯を記録する</ButtonLink>}>
            飲んだコーヒーの名前と、感じたことを少しだけ。それが最初の一歩です。
          </EmptyState>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((n) => {
            const url = n.photo_path ? photos.get(n.photo_path) : undefined;
            return (
              <li key={n.id}>
                <Link href={`/mypage/tasting/${n.id}`} className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-paper transition-colors duration-500 hover:border-coffee">
                  {url ? (
                    <div className="relative aspect-[16/10] bg-cream">
                      <Image src={url} alt="" fill unoptimized sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                    </div>
                  ) : null}
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-mono text-[0.62rem] tracking-[0.16em] text-ink-muted uppercase">{formatDate(n.tasted_on)}</span>
                      <OverallBadge value={n.overall_score} />
                    </div>
                    <h2 className="heading-serif text-lg leading-snug text-coffee group-hover:underline group-hover:underline-offset-4">{n.coffee_name}</h2>
                    <p className="text-xs leading-relaxed text-ink-muted">
                      {[n.country, n.region, n.process, roastLevelLabel(n.roast_level), n.shop_name].filter(Boolean).join(" ・ ") || "詳細は未記入"}
                    </p>
                    <div className="mt-auto flex flex-col gap-1 pt-2">
                      {TASTE_SCORES.slice(0, 3).map((t) => (
                        <ScoreMeter key={t.key} label={t.label} value={n[t.key]} size="sm" />
                      ))}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type ScoredNote = Record<(typeof TASTE_SCORES)[number]["key"], number | null> & { overall_score: number | null };

/** これまでの記録から見える好みの傾向(各項目の平均) */
function TasteProfile({ notes }: { notes: readonly ScoredNote[] }) {
  const scored = notes.filter((n) => TASTE_SCORES.some((t) => n[t.key] !== null));
  if (scored.length < 2) return null;
  const avg = (key: keyof ScoredNote) => {
    const values = notes.map((n) => n[key]).filter((v): v is number => v !== null);
    return values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
  };
  const liked = notes.filter((n) => (n.overall_score ?? 0) >= 4);
  return (
    <section aria-labelledby="profile-heading" className="grid gap-6 rounded-card border border-coffee/20 bg-paper p-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:p-8">
      <div className="flex flex-col gap-3">
        <p className="eyebrow">Your palate</p>
        <h2 id="profile-heading" className="heading-serif text-xl text-coffee">
          これまでの味わいの傾向
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          評価を付けた {scored.length} 件の平均です。総合評価4以上の一杯は {liked.length} 件。記録が増えるほど、好みの輪郭がはっきりしていきます。
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {TASTE_SCORES.map((t) => {
          const value = avg(t.key);
          return (
            <div key={t.key} className="flex items-center gap-3 text-sm">
              <span className="w-14 shrink-0 text-ink-muted">{t.label}</span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-cream" role="img" aria-label={value ? `${t.label}の平均 ${value}` : `${t.label} 記録なし`}>
                <span className="absolute inset-y-0 left-0 rounded-full bg-terracotta" style={{ width: `${((value ?? 0) / 5) * 100}%` }} />
              </span>
              <span className="w-8 text-right font-display text-coffee">{value ?? "—"}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
