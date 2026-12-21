import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\//.test(v), "https:// から始まる URL を入力してください")
  .transform((v) => (v === "" ? null : v));

/** 管理画面の記事フォーム */
export const articleFormSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]).transform((v) => (v === "" ? null : v)),
  title: z.string().trim().min(1, "タイトルを入力してください").max(120, "タイトルは120文字以内にしてください"),
  slug: z
    .string()
    .trim()
    .min(1, "スラッグを入力してください")
    .max(80, "スラッグは80文字以内にしてください")
    .regex(/^[a-z0-9-]+$/, "半角英小文字・数字・ハイフンのみ使えます(例:what-is-coffee)"),
  categoryId: z.uuid("カテゴリを選んでください"),
  level: z.coerce.number().int().min(1, "レベルを選んでください").max(5, "レベルを選んでください"),
  readingMinutes: z.coerce
    .number({ error: "数字で入力してください" })
    .int("整数で入力してください")
    .min(1, "1分以上にしてください")
    .max(60, "60分以内にしてください"),
  summary: z.string().trim().max(300, "概要は300文字以内にしてください"),
  body: z.string().trim().min(1, "本文を入力してください").max(40000, "本文が長すぎます"),
  tags: z
    .string()
    .transform((v) =>
      [...new Set(v.split(/[,、\n]/).map((t) => t.trim().replace(/^#/, "")).filter(Boolean))],
    )
    .pipe(z.array(z.string().max(30, "タグは1つ30文字以内にしてください")).max(12, "タグは12個までにしてください")),
  sources: z
    .string()
    .transform((v) => v.split("\n").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(300)).max(20, "参考資料は20件までにしてください")),
  coverImageUrl: optionalUrl,
  coverImageAlt: z.string().trim().max(200).transform((v) => (v === "" ? null : v)),
  status: z.enum(["draft", "published"], { error: "公開状態を選んでください" }),
});

export type ArticleFormInput = z.input<typeof articleFormSchema>;
export type ArticleFormField = keyof ArticleFormInput;
