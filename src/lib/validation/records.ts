import { z } from "zod";
import { BREWERS, ROAST_LEVELS, parseDuration } from "@/lib/records/labels";

// ---------------------------------------------------------------- 共通の部品

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max}文字以内にしてください`)
    .transform((v) => (v === "" ? null : v));

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label}を入力してください`).max(max, `${label}は${max}文字以内にしてください`);

const longText = (max: number) => z.string().trim().max(max, `${max}文字以内にしてください`);

function toNumber(v: string): number {
  return Number(v.normalize("NFKC").trim().replace(/[gｇ℃°]/g, ""));
}

/** 数値(必須)。小数1桁まで */
const requiredNumber = (label: string, min: number, max: number, unit: string) =>
  z
    .string()
    .trim()
    .min(1, `${label}を入力してください`)
    .refine((v) => Number.isFinite(toNumber(v)), "数字で入力してください")
    .transform(toNumber)
    .refine((n) => n >= min && n <= max, `${min}〜${max}${unit}の範囲で入力してください`)
    .transform((n) => Math.round(n * 10) / 10);

/** 数値(任意) */
const optionalNumber = (min: number, max: number, unit: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || Number.isFinite(toNumber(v)), "数字で入力してください")
    .transform((v) => (v === "" ? null : Math.round(toNumber(v) * 10) / 10))
    .refine((n) => n === null || (n >= min && n <= max), `${min}〜${max}${unit}の範囲で入力してください`);

/** 時間(「3:05」「185」など。任意) */
const optionalDuration = (max: number) =>
  z
    .string()
    .transform(parseDuration)
    .refine((n) => n === null || Number.isFinite(n), "「3:05」のように分:秒で入力してください")
    .refine((n) => n === null || (n >= 0 && n <= max), "時間が長すぎます");

/** 5段階評価(任意) */
const optionalScore = z
  .string()
  .refine((v) => v === "" || /^[1-5]$/.test(v), "1〜5で選んでください")
  .transform((v) => (v === "" ? null : Number(v)));

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日付を選んでください");

const roastLevel = z
  .string()
  .refine((v) => v === "" || ROAST_LEVELS.some((r) => r.value === v), "焙煎度を選び直してください")
  .transform((v) => (v === "" ? null : (v as (typeof ROAST_LEVELS)[number]["value"])));

const id = z.union([z.uuid(), z.literal("")]).transform((v) => (v === "" ? null : v));

// ---------------------------------------------------------------- テイスティングノート

export const tastingFormSchema = z.object({
  id,
  coffeeName: requiredText("コーヒー名", 100),
  country: optionalText(60),
  region: optionalText(60),
  farm: optionalText(100),
  variety: optionalText(60),
  process: optionalText(60),
  roastLevel,
  shopName: optionalText(100),
  tastedOn: date,
  aroma: optionalScore,
  acidity: optionalScore,
  bitterness: optionalScore,
  sweetness: optionalScore,
  body: optionalScore,
  aftertaste: optionalScore,
  overall: optionalScore,
  memo: longText(4000),
});

export type TastingFormField = keyof z.input<typeof tastingFormSchema>;

// ---------------------------------------------------------------- 抽出レシピ

export const POUR_LIMIT = 10;

export const recipeFormSchema = z
  .object({
    id,
    name: requiredText("レシピ名", 100),
    beanName: optionalText(100),
    brewer: z.enum(BREWERS.map((b) => b.value) as [string, ...string[]], { error: "抽出器具を選んでください" }),
    doseG: requiredNumber("コーヒー粉量", 1, 500, "g"),
    waterG: requiredNumber("お湯の量", 1, 5000, "g"),
    waterTempC: optionalNumber(0, 100, "℃"),
    grindSize: optionalText(40),
    bloomSeconds: optionalDuration(600),
    totalTimeSeconds: optionalDuration(3600),
    brewMethod: longText(2000),
    flavorNotes: longText(1000),
    comment: longText(2000),
    /** 注湯ごとの湯量(g)と開始時間。湯量が空欄の行は無視する */
    pours: z
      .array(z.object({ water: z.string(), start: z.string() }))
      .transform((list) => list.map((p) => ({ water: p.water.normalize("NFKC").trim(), start: p.start })).filter((p) => p.water !== ""))
      .refine(
        (list) => list.every((p) => Number.isFinite(toNumber(p.water)) && toNumber(p.water) > 0 && toNumber(p.water) <= 5000),
        "注湯の湯量は正の数字で入力してください",
      )
      .refine((list) => list.every((p) => Number.isFinite(parseDuration(p.start) ?? 0)), "注湯の開始時間は「0:30」のように入力してください")
      .transform((list) => list.map((p) => ({ waterG: Math.round(toNumber(p.water) * 10) / 10, startSeconds: parseDuration(p.start) })))
      .refine((list) => list.length <= POUR_LIMIT, `注湯は${POUR_LIMIT}回までです`),
  })
  .superRefine((v, ctx) => {
    if (v.bloomSeconds !== null && v.totalTimeSeconds !== null && v.bloomSeconds > v.totalTimeSeconds) {
      ctx.addIssue({ code: "custom", path: ["bloomSeconds"], message: "蒸らし時間は抽出時間より短くしてください" });
    }
  });

export type RecipeFormField = keyof z.input<typeof recipeFormSchema>;

// ---------------------------------------------------------------- 焙煎記録

export const roastFormSchema = z
  .object({
    id,
    beanName: requiredText("豆の名前", 100),
    country: optionalText(60),
    region: optionalText(60),
    variety: optionalText(60),
    process: optionalText(60),
    greenSupplier: optionalText(100),
    roastedOn: date,
    roasterMachine: optionalText(100),
    greenWeightG: requiredNumber("焙煎前の重量", 1, 100000, "g"),
    roastedWeightG: requiredNumber("焙煎後の重量", 1, 100000, "g"),
    durationSeconds: optionalDuration(7200),
    chargeTempC: optionalNumber(0, 400, "℃"),
    dropTempC: optionalNumber(0, 400, "℃"),
    firstCrackSeconds: optionalDuration(7200),
    secondCrackSeconds: optionalDuration(7200),
    roastLevel,
    notes: longText(4000),
    rating: optionalScore,
  })
  .superRefine((v, ctx) => {
    if (v.roastedWeightG > v.greenWeightG) {
      ctx.addIssue({ code: "custom", path: ["roastedWeightG"], message: "焙煎後の重量は焙煎前より軽くなります。数字を確かめてください" });
    }
    if (v.firstCrackSeconds !== null && v.secondCrackSeconds !== null && v.secondCrackSeconds <= v.firstCrackSeconds) {
      ctx.addIssue({ code: "custom", path: ["secondCrackSeconds"], message: "2ハゼは1ハゼより後の時間にしてください" });
    }
    if (v.durationSeconds !== null) {
      if (v.firstCrackSeconds !== null && v.firstCrackSeconds > v.durationSeconds) {
        ctx.addIssue({ code: "custom", path: ["firstCrackSeconds"], message: "焙煎時間の範囲内にしてください" });
      }
      if (v.secondCrackSeconds !== null && v.secondCrackSeconds > v.durationSeconds) {
        ctx.addIssue({ code: "custom", path: ["secondCrackSeconds"], message: "焙煎時間の範囲内にしてください" });
      }
    }
  });

export type RoastFormField = keyof z.input<typeof roastFormSchema>;
