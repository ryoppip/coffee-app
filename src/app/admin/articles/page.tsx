import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LevelBadge } from "@/components/learn/level-badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "記事の管理", robots: { index: false } };

export default function AdminArticlesPage({ searchParams }: PageProps<"/admin/articles">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminArticles searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminArticles({ searchParams }: Pick<PageProps<"/admin/articles">, "searchParams">) {
  await requireAdmin("/admin/articles");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = supabase
    ? await supabase
        .from("coffee_articles")
        .select("id, slug, title, level, status, updated_at, category:coffee_categories(name, sort_order)")
        .order("updated_at", { ascending: false })
    : { data: [], error: null };
  if (error) throw new Error(`記事の取得に失敗しました: ${error.message}`);
  const articles = data ?? [];
  const fmt = new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" });

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading as="h1" eyebrow="Articles" title="図鑑の記事" description={`全${articles.length}件(下書きを含む)`} />
        <ButtonLink href="/admin/articles/new">新しい記事を書く</ButtonLink>
      </div>
      {params.deleted ? <Notice tone="success">記事を削除しました。</Notice> : null}
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}
      {articles.length === 0 ? (
        <EmptyState title="記事はまだありません" action={<ButtonLink href="/admin/articles/new" variant="secondary">最初の記事を書く</ButtonLink>} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-paper">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-cream text-xs tracking-[0.1em] text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-normal">タイトル</th>
                <th className="px-4 py-3 font-normal">カテゴリ</th>
                <th className="px-4 py-3 font-normal">レベル</th>
                <th className="px-4 py-3 font-normal">状態</th>
                <th className="px-4 py-3 font-normal">更新日時</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/admin/articles/${a.id}`} className="text-coffee underline-offset-4 hover:underline">
                      {a.title}
                    </Link>
                    <span className="block text-xs text-ink-muted">{a.slug}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{a.category?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <LevelBadge level={a.level} />
                  </td>
                  <td className="px-4 py-3">
                    {a.status === "published" ? (
                      <span className="text-olive">公開中</span>
                    ) : (
                      <span className="text-ink-muted">下書き</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">{fmt.format(new Date(a.updated_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
