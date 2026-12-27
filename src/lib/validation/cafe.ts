import { z } from "zod";
import { BREW_METHODS, PREFECTURES, ROAST_LEVELS, SERVICES, SHOP_TYPES } from "@/lib/cafes/labels";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

const optionalUrl = z
  .string()
  .trim()
  .max(500, "URL が長すぎます")
  .refine((v) => v === "" || /^https?:\/\/[^\s]+$/.test(v), "http:// または https:// から始まる URL を入力してください")
  .transform((v) => (v === "" ? null : v));

const optionalCoordinate = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max), message)
    .transform((v) => (v === "" ? null : Number(v)));

const list = (max: number, itemMax: number) =>
  z
    .string()
    .transform((v) => [...new Set(v.split(/[,、\n]/).map((t) => t.trim()).filter(Boolean))])
    .pipe(z.array(z.string().max(itemMax, `1つ${itemMax}文字以内にしてください`)).max(max, `${max}個までにしてください`));

const choices = (options: readonly { value: string }[], message: string) =>
  z.array(z.enum(options.map((o) => o.value) as [string, ...string[]], { error: message })).transform((v) => [...new Set(v)]);

/** 管理画面の店舗フォーム。実在店舗は取得元の URL と確認日が必須(DB の制約と同じ規則) */
export const cafeFormSchema = z
  .object({
    id: z.union([z.uuid(), z.literal("")]).transform((v) => (v === "" ? null : v)),
    name: z.string().trim().min(1, "店名を入力してください").max(100, "店名は100文字以内にしてください"),
    slug: z
      .string()
      .trim()
      .min(1, "スラッグを入力してください")
      .max(80, "スラッグは80文字以内にしてください")
      .regex(/^[a-z0-9-]+$/, "半角英小文字・数字・ハイフンのみ使えます(例:roads-coffee)"),
    prefecture: z.enum(PREFECTURES, { error: "県を選んでください" }),
    city: z.string().trim().min(1, "市区町村を入力してください").max(40, "市区町村は40文字以内にしてください"),
    address: z.string().trim().min(1, "住所を入力してください").max(200, "住所は200文字以内にしてください"),
    // 4県の範囲(おおよそ)に入っているかを確かめ、取り違えを防ぐ
    latitude: optionalCoordinate(33.5, 36.7, "4県の範囲の緯度(33.5〜36.7)を入力してください"),
    longitude: optionalCoordinate(135.5, 139.5, "4県の範囲の経度(135.5〜139.5)を入力してください"),
    shopTypes: z.array(z.enum(SHOP_TYPES.map((t) => t.value) as [string, ...string[]], { error: "お店の種類が正しくありません" })),
    description: z.string().trim().max(600, "紹介文は600文字以内にしてください"),
    features: list(12, 20),
    roastLevels: choices(ROAST_LEVELS, "焙煎度が正しくありません"),
    origins: list(30, 20),
    brewMethods: choices(BREW_METHODS, "淹れ方が正しくありません"),
    services: choices(SERVICES, "サービスが正しくありません"),
    businessHours: optionalText(200, "200文字以内にしてください"),
    regularHoliday: optionalText(100, "100文字以内にしてください"),
    websiteUrl: optionalUrl,
    instagramUrl: optionalUrl,
    sourceName: z.string().trim().min(1, "取得元を入力してください").max(200, "取得元は200文字以内にしてください"),
    sourceUrl: optionalUrl,
    sourceCheckedOn: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "日付を選んでください")
      .transform((v) => (v === "" ? null : v)),
    isSample: z.boolean(),
    verified: z.boolean(),
    status: z.enum(["draft", "published"], { error: "公開状態を選んでください" }),
  })
  .superRefine((v, ctx) => {
    if ((v.latitude === null) !== (v.longitude === null)) {
      ctx.addIssue({ code: "custom", path: [v.latitude === null ? "latitude" : "longitude"], message: "緯度と経度は両方入力してください" });
    }
    if (v.isSample && !v.verified) {
      ctx.addIssue({ code: "custom", path: ["verified"], message: "サンプルのお店は「確認済み」のままにしてください" });
    }
    if (!v.isSample) {
      if (!v.sourceUrl) ctx.addIssue({ code: "custom", path: ["sourceUrl"], message: "実在のお店は、情報を確かめたページの URL が必要です" });
      if (!v.sourceCheckedOn) ctx.addIssue({ code: "custom", path: ["sourceCheckedOn"], message: "実在のお店は、確認した日が必要です" });
    }
  });

export type CafeFormField =
  | "id"
  | "name"
  | "slug"
  | "prefecture"
  | "city"
  | "address"
  | "latitude"
  | "longitude"
  | "shopTypes"
  | "description"
  | "features"
  | "roastLevels"
  | "origins"
  | "brewMethods"
  | "services"
  | "businessHours"
  | "regularHoliday"
  | "websiteUrl"
  | "instagramUrl"
  | "sourceName"
  | "sourceUrl"
  | "sourceCheckedOn"
  | "isSample"
  | "verified"
  | "status";
