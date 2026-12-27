import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { formatCheckedOn } from "@/lib/cafes/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/ui/submit-button";
import { refreshCafes } from "./actions";

export const metadata: Metadata = { title: "お店の管理", robots: { index: false } };

export default function AdminCafesPage({ searchParams }: PageProps<"/admin/cafes">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminCafes searchParams={searchParams} />
    </Suspense>
  );
}

const PER_PAGE = 50;

const VIEWS = [
  { value: "verified", label: "確認済み" },
  { value: "unverified", label: "未確認(OpenStreetMap など)" },
] as const;

async function AdminCafes({ searchParams }: Pick<PageProps<"/admin/cafes">, "searchParams">) {
  await requireAdmin("/admin/cafes");
  const params = await searchParams;
  const view = params.view === "unverified" ? "unverified" : "verified";
  const pageParam = Array.isArray(params.page) ? params.page[0] : params.page;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  const [list, verifiedCount, unverifiedCount, sampleCount] = await Promise.all([
    supabase
      .from("cafes")
      .select("id, slug, name, prefecture, city, status, is_sample, source_name, source_checked_on", { count: "exact" })
      .eq("verified", view === "verified")
      .order("is_sample")
      .order("prefecture")
      .order("name")
      .order("id")
      .range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    supabase.from("cafes").select("id", { count: "exact", head: true }).eq("verified", true).eq("is_sample", false),
    supabase.from("cafes").select("id", { count: "exact", head: true }).eq("verified", false),
    supabase.from("cafes").select("id", { count: "exact", head: true }).eq("is_sample", true),
  ]);
  if (list.error) throw new Error(`お店の取得に失敗しました: ${list.error.message}`);
  const cafes = list.data;
  const pages = Math.max(1, Math.ceil((list.count ?? 0) / PER_PAGE));
  const total = (verifiedCount.count ?? 0) + (unverifiedCount.count ?? 0) + (sampleCount.count ?? 0);
  const pageHref = (n: number) => `/admin/cafes?view=${view}${n > 1 ? `&page=${n}` : ""}`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="カフェ"
          title="お店"
          description={`全${total}件(確認済み ${verifiedCount.count ?? 0}件・未確認 ${unverifiedCount.count ?? 0}件・サンプル ${sampleCount.count ?? 0}件、下書きを含む)`}
        />
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/admin/cafes/candidates" variant="secondary">
            候補を探す(OpenStreetMap)
          </ButtonLink>
          <ButtonLink href="/admin/cafes/new">お店を登録する</ButtonLink>
        </div>
      </div>
      {params.deleted ? <Notice tone="success">お店を削除しました。</Notice> : null}
      {params.refreshed ? <Notice tone="success">公開ページのお店の表示を最新にしました。</Notice> : null}
      <form action={refreshCafes} className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-cream/60 px-5 py-4">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-ink-muted">
          公開ページのお店の一覧は、数時間ごとに読み直しています。SQL Editor でお店のデータを入れたあとは、このボタンですぐに反映できます(管理画面で保存したときは自動で反映されます)。
        </p>
        <SubmitButton pendingLabel="反映しています" variant="secondary" size="md">
          お店の表示を最新にする
        </SubmitButton>
      </form>
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}
      <nav aria-label="お店の絞り込み" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link
            key={v.value}
            href={`/admin/cafes?view=${v.value}`}
            aria-current={v.value === view ? "page" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              v.value === view ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper text-ink-muted hover:text-coffee"
            }`}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      {cafes.length === 0 ? (
        <EmptyState title="お店はまだありません" action={<ButtonLink href="/admin/cafes/new" variant="secondary">最初のお店を登録する</ButtonLink>} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-paper">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="bg-cream text-xs tracking-[0.1em] text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-normal">店名</th>
                <th className="px-4 py-3 font-normal">エリア</th>
                <th className="px-4 py-3 font-normal">取得元・確認日</th>
                <th className="px-4 py-3 font-normal">状態</th>
              </tr>
            </thead>
            <tbody>
              {cafes.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/admin/cafes/${c.id}`} className="text-coffee underline-offset-4 hover:underline">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-ink-muted">{c.slug}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {c.prefecture} {c.city}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {c.is_sample ? "サンプル(架空)" : `${c.source_name}${c.source_checked_on ? `/${formatCheckedOn(c.source_checked_on)}` : ""}`}
                  </td>
                  <td className="px-4 py-3">
                    {c.status === "published" ? <span className="text-olive">公開中</span> : <span className="text-ink-muted">下書き</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 ? (
        <nav aria-label="ページ" className="flex items-center justify-center gap-4 text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="text-coffee underline underline-offset-4">
              前へ
            </Link>
          ) : null}
          <span className="font-mono text-xs text-ink-muted">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="text-coffee underline underline-offset-4">
              次へ
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
