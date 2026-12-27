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

export const metadata: Metadata = { title: "お店の管理", robots: { index: false } };

export default function AdminCafesPage({ searchParams }: PageProps<"/admin/cafes">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminCafes searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminCafes({ searchParams }: Pick<PageProps<"/admin/cafes">, "searchParams">) {
  await requireAdmin("/admin/cafes");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = supabase
    ? await supabase
        .from("cafes")
        .select("id, slug, name, prefecture, city, status, is_sample, source_name, source_checked_on")
        .order("is_sample")
        .order("prefecture")
        .order("name")
    : { data: [], error: null };
  if (error) throw new Error(`お店の取得に失敗しました: ${error.message}`);
  const cafes = data ?? [];
  const real = cafes.filter((c) => !c.is_sample).length;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="カフェ"
          title="お店"
          description={`全${cafes.length}件(実在 ${real}件・サンプル ${cafes.length - real}件、下書きを含む)`}
        />
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/admin/cafes/candidates" variant="secondary">
            候補を探す(OpenStreetMap)
          </ButtonLink>
          <ButtonLink href="/admin/cafes/new">お店を登録する</ButtonLink>
        </div>
      </div>
      {params.deleted ? <Notice tone="success">お店を削除しました。</Notice> : null}
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}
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
    </div>
  );
}
