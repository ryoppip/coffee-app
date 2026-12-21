import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { getCategories } from "@/lib/content/articles";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "新しい記事", robots: { index: false } };

export default function NewArticlePage() {
  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/articles" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← 記事の一覧へ
      </Link>
      <SectionHeading as="h1" eyebrow="New article" title="新しい記事を書く" />
      <Suspense fallback={<LoadingState />}>
        <NewArticleForm />
      </Suspense>
    </div>
  );
}

async function NewArticleForm() {
  await requireAdmin("/admin/articles/new");
  const categories = await getCategories();
  return <ArticleEditor article={null} categories={categories} />;
}
