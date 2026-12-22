"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isCurrentUserAdmin } from "@/lib/auth/dal";
import { LEARNING_TAG } from "@/lib/content/articles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { type ArticleFormField, articleFormSchema } from "@/lib/validation/article";

export type ArticleFormState = {
  error?: string;
  saved?: boolean;
  fieldErrors?: FieldErrors<ArticleFormField>;
  /** 送信された値。React はフォーム送信後に入力欄を初期値へ戻すため、これを初期値にして入力内容を保つ */
  values?: Record<ArticleFormField, string>;
};

const FIELDS = [
  "id",
  "title",
  "slug",
  "categoryId",
  "level",
  "readingMinutes",
  "summary",
  "body",
  "tags",
  "sources",
  "coverImageUrl",
  "coverImageAlt",
  "status",
] as const satisfies readonly ArticleFormField[];

async function adminClient() {
  // RLS でも管理者以外の書き込みは拒否されるが、画面にも明確なエラーを返すため先に確認する
  if (!(await getCurrentUser())) return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" } as const;
  if (!(await isCurrentUserAdmin())) return { error: "この操作を行う権限がありません。" } as const;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase の接続設定が見つかりません。" } as const;
  return { supabase } as const;
}

export async function saveArticle(_prev: ArticleFormState, formData: FormData): Promise<ArticleFormState> {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<ArticleFormField, string>;
  const parsed = articleFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "入力内容を確認してください。", fieldErrors: toFieldErrors(parsed.error), values: raw };
  }

  const client = await adminClient();
  if ("error" in client) return { error: client.error, values: raw };
  const { supabase } = client;
  const v = parsed.data;

  const values = {
    title: v.title,
    slug: v.slug,
    category_id: v.categoryId,
    level: v.level as 1 | 2 | 3 | 4 | 5,
    reading_minutes: v.readingMinutes,
    summary: v.summary,
    body: v.body,
    tags: v.tags,
    sources: v.sources,
    cover_image_url: v.coverImageUrl,
    cover_image_alt: v.coverImageAlt,
    status: v.status,
  };

  let id = v.id;
  if (id) {
    const { data: current, error: readError } = await supabase
      .from("coffee_articles")
      .select("published_at")
      .eq("id", id)
      .maybeSingle();
    if (readError || !current) return { error: "記事が見つかりませんでした。", values: raw };
    const { error } = await supabase
      .from("coffee_articles")
      .update({
        ...values,
        published_at: v.status === "published" ? (current.published_at ?? new Date().toISOString()) : current.published_at,
      })
      .eq("id", id);
    if (error) return saveError(error.code, raw);
  } else {
    const { data, error } = await supabase
      .from("coffee_articles")
      .insert({ ...values, published_at: v.status === "published" ? new Date().toISOString() : null })
      .select("id")
      .single();
    if (error) return saveError(error.code, raw);
    id = data.id;
  }

  updateTag(LEARNING_TAG);
  if (!v.id) redirect(`/admin/articles/${id}?created=1`);
  return { saved: true, values: raw };
}

function saveError(code: string | undefined, raw: Record<ArticleFormField, string>): ArticleFormState {
  if (code === "23505") {
    return { error: "同じスラッグの記事がすでにあります。", fieldErrors: { slug: "このスラッグは使われています" }, values: raw };
  }
  return { error: "保存できませんでした。時間をおいて再度お試しください。", values: raw };
}

export async function deleteArticle(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/articles?error=delete");
  const client = await adminClient();
  if ("error" in client) redirect("/admin/articles?error=delete");
  const { error } = await client.supabase.from("coffee_articles").delete().eq("id", id.data);
  if (error) redirect("/admin/articles?error=delete");
  updateTag(LEARNING_TAG);
  redirect("/admin/articles?deleted=1");
}
