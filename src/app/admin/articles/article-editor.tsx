"use client";

import { useActionState, useState } from "react";
import { Markdown } from "@/components/content/markdown";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { LEVELS } from "@/lib/content/labels";
import { type ArticleFormState, saveArticle } from "./actions";

export type EditableArticle = {
  id: string;
  title: string;
  slug: string;
  category_id: string;
  level: number;
  reading_minutes: number;
  summary: string;
  body: string;
  tags: string[];
  sources: string[];
  cover_image_url: string | null;
  cover_image_alt: string | null;
  status: "draft" | "published";
};

const SELECT =
  "w-full rounded-lg border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink focus:border-coffee focus:outline-none";

const BODY_HINT = `Markdown で書けます。見出しは「## 」、表も使えます。
注記ブロック:「> [!FACT]」事実 /「> [!TREND]」一般的な傾向 /「> [!TASTE]」個人差のある評価 /「> [!TIP]」やってみよう`;

export function ArticleEditor({
  article,
  categories,
  created = false,
}: {
  article: EditableArticle | null;
  categories: { id: string; name: string }[];
  created?: boolean;
}) {
  const [state, formAction] = useActionState<ArticleFormState, FormData>(saveArticle, {});
  const [body, setBody] = useState(article?.body ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const fe = state.fieldErrors ?? {};
  // 送信後は送った値を初期値にする(エラー時に入力内容が消えないように)
  const initial = state.values ?? {
    title: article?.title ?? "",
    slug: article?.slug ?? "",
    status: article?.status ?? "draft",
    categoryId: article?.category_id ?? "",
    level: String(article?.level ?? 1),
    readingMinutes: String(article?.reading_minutes ?? 3),
    summary: article?.summary ?? "",
    tags: article?.tags.join(", ") ?? "",
    sources: article?.sources.join("\n") ?? "",
    coverImageUrl: article?.cover_image_url ?? "",
    coverImageAlt: article?.cover_image_alt ?? "",
  };

  return (
    <form action={formAction} noValidate className="flex flex-col gap-7">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.saved || created ? <Notice tone="success">保存しました。</Notice> : null}
      <input type="hidden" name="id" value={article?.id ?? ""} />

      <TextField label="タイトル" name="title" required defaultValue={initial.title} error={fe.title} maxLength={120} />
      <div className="grid gap-6 md:grid-cols-2">
        <TextField
          label="スラッグ(URL)"
          name="slug"
          required
          defaultValue={initial.slug}
          error={fe.slug}
          hint="半角英小文字・数字・ハイフン。例:what-is-coffee"
          maxLength={80}
        />
        <div className="flex flex-col gap-2">
          <label htmlFor="status" className="text-sm tracking-[0.08em]">
            公開状態
          </label>
          <select id="status" name="status" defaultValue={initial.status} className={SELECT}>
            <option value="draft">下書き(管理者のみ表示)</option>
            <option value="published">公開</option>
          </select>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="categoryId" className="text-sm tracking-[0.08em]">
            カテゴリ<span className="ml-2 text-xs text-olive">必須</span>
          </label>
          <select id="categoryId" name="categoryId" defaultValue={initial.categoryId} className={SELECT} aria-invalid={fe.categoryId ? true : undefined}>
            <option value="" disabled>
              選んでください
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {fe.categoryId ? <p className="text-xs text-danger">{fe.categoryId}</p> : null}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="level" className="text-sm tracking-[0.08em]">
            レベル
          </label>
          <select id="level" name="level" defaultValue={initial.level} className={SELECT}>
            {LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.en} {l.label}
              </option>
            ))}
          </select>
        </div>
        <TextField
          label="読了の目安(分)"
          name="readingMinutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={60}
          defaultValue={initial.readingMinutes}
          error={fe.readingMinutes}
        />
      </div>
      <TextAreaField label="概要" name="summary" defaultValue={initial.summary} error={fe.summary} maxLength={300} className="min-h-20" hint="一覧と記事冒頭に表示されます。300文字まで。" />

      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="body" className="text-sm tracking-[0.08em]">
            本文<span className="ml-2 text-xs text-olive">必須</span>
          </label>
          <div role="tablist" aria-label="本文の表示" className="flex gap-1 rounded-full border border-line p-1 text-xs">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-full px-3 py-1 ${tab === t ? "bg-coffee text-ivory" : "text-ink-muted"}`}
              >
                {t === "write" ? "編集" : "プレビュー"}
              </button>
            ))}
          </div>
        </div>
        <textarea
          id="body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={fe.body ? true : undefined}
          aria-describedby="body-hint"
          hidden={tab !== "write"}
          className="min-h-[28rem] w-full rounded-lg border border-line bg-paper px-4 py-3 font-mono text-sm leading-relaxed focus:border-coffee focus:outline-none"
        />
        {tab === "preview" ? (
          <div className="min-h-[28rem] rounded-lg border border-line bg-ivory px-5 py-6">
            {body.trim() ? <Markdown>{body}</Markdown> : <p className="text-sm text-ink-muted">本文がまだありません。</p>}
          </div>
        ) : null}
        <p id="body-hint" className="whitespace-pre-line text-xs leading-relaxed text-ink-muted">
          {BODY_HINT}
        </p>
        {fe.body ? <p className="text-xs text-danger">{fe.body}</p> : null}
      </div>

      <TextField
        label="タグ"
        name="tags"
        defaultValue={initial.tags}
        error={fe.tags}
        hint="カンマ区切り。例:アラビカ, 品種, 入門"
      />
      <TextAreaField
        label="参考にした資料"
        name="sources"
        defaultValue={initial.sources}
        error={fe.sources}
        className="min-h-24"
        hint="1行に1件。正確性のため、記事の根拠となる資料を記載してください。"
      />
      <div className="grid gap-6 md:grid-cols-2">
        <TextField label="カバー画像の URL" name="coverImageUrl" type="url" defaultValue={initial.coverImageUrl} error={fe.coverImageUrl} hint="任意。https:// から始まる URL" />
        <TextField label="カバー画像の説明(代替テキスト)" name="coverImageAlt" defaultValue={initial.coverImageAlt} error={fe.coverImageAlt} />
      </div>

      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton pendingLabel="保存しています">保存する</SubmitButton>
      </div>
    </form>
  );
}
