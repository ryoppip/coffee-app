import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { getCategories } from "@/lib/content/articles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteArticle } from "../actions";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "記事の編集", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditArticlePage({ params, searchParams }: PageProps<"/admin/articles/[id]">) {
  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/articles" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← 記事の一覧へ
      </Link>
      <Suspense fallback={<LoadingState />}>
        <EditArticle params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditArticle({ params, searchParams }: PageProps<"/admin/articles/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/articles/${id}`);
  if (!UUID.test(id)) notFound();
  const { created } = await searchParams;

  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const [{ data: article, error }, categories] = await Promise.all([
    supabase
      .from("coffee_articles")
      .select("id, title, slug, category_id, level, reading_minutes, summary, body, tags, sources, cover_image_url, cover_image_alt, status")
      .eq("id", id)
      .maybeSingle(),
    getCategories(),
  ]);
  if (error) throw new Error(`記事の取得に失敗しました: ${error.message}`);
  if (!article) notFound();

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading as="h1" eyebrow="Edit article" title={article.title} />
        {article.status === "published" ? (
          <Link href={`/learn/articles/${article.slug}`} className="text-sm text-coffee underline underline-offset-4">
            公開ページを見る
          </Link>
        ) : null}
      </div>
      <ArticleEditor article={article} categories={categories} created={created === "1"} />
      <form action={deleteArticle} className="flex flex-col items-start gap-3 border-t border-line pt-8">
        <input type="hidden" name="id" value={article.id} />
        <p className="text-xs text-ink-muted">
          削除すると元に戻せません。ユーザーのお気に入り・学習済みの記録も削除されます。公開をやめるだけなら「下書き」にしてください。
        </p>
        <ConfirmSubmitButton message="この記事を削除します。よろしいですか?" className="px-0 text-sm text-danger">
          この記事を削除する
        </ConfirmSubmitButton>
      </form>
    </div>
  );
}
