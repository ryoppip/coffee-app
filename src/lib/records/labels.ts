import type { Brewer, RoastLevel } from "@/types/database";

/** 焙煎度(日本で一般的な8段階、浅い順) */
export const ROAST_LEVELS = [
  { value: "light", label: "ライト", depth: "浅煎り" },
  { value: "cinnamon", label: "シナモン", depth: "浅煎り" },
  { value: "medium", label: "ミディアム", depth: "中煎り" },
  { value: "high", label: "ハイ", depth: "中煎り" },
  { value: "city", label: "シティ", depth: "中深煎り" },
  { value: "full_city", label: "フルシティ", depth: "中深煎り" },
  { value: "french", label: "フレンチ", depth: "深煎り" },
  { value: "italian", label: "イタリアン", depth: "深煎り" },
] as const satisfies readonly { value: RoastLevel; label: string; depth: string }[];

export function isRoastLevel(value: unknown): value is RoastLevel {
  return ROAST_LEVELS.some((r) => r.value === value);
}

export function roastLevelLabel(value: string | null): string | null {
  const level = ROAST_LEVELS.find((r) => r.value === value);
  return level ? `${level.label}(${level.depth})` : null;
}

/** 抽出器具 */
export const BREWERS = [
  { value: "hario_v60", label: "ハリオ V60" },
  { value: "kalita_wave", label: "カリタ ウェーブ" },
  { value: "origami", label: "ORIGAMI" },
  { value: "chemex", label: "ケメックス" },
  { value: "clever", label: "クレバー(浸漬式ドリッパー)" },
  { value: "french_press", label: "フレンチプレス" },
  { value: "aeropress", label: "エアロプレス" },
  { value: "siphon", label: "サイフォン" },
  { value: "espresso", label: "エスプレッソ" },
  { value: "other", label: "その他" },
] as const satisfies readonly { value: Brewer; label: string }[];

export function isBrewer(value: unknown): value is Brewer {
  return BREWERS.some((b) => b.value === value);
}

export function brewerLabel(value: string): string {
  return BREWERS.find((b) => b.value === value)?.label ?? value;
}

/** 精製方法の入力候補(自由入力もできる) */
export const PROCESS_SUGGESTIONS = ["ウォッシュト", "ナチュラル", "ハニー", "パルプドナチュラル", "スマトラ式", "アナエロビック"] as const;

/** 挽き目の入力候補 */
export const GRIND_SUGGESTIONS = ["極細挽き", "細挽き", "中細挽き", "中挽き", "中粗挽き", "粗挽き"] as const;

/** テイスティングの評価項目(5段階) */
export const TASTE_SCORES = [
  { key: "aroma_score", field: "aroma", label: "香り" },
  { key: "acidity_score", field: "acidity", label: "酸味" },
  { key: "bitterness_score", field: "bitterness", label: "苦味" },
  { key: "sweetness_score", field: "sweetness", label: "甘み" },
  { key: "body_score", field: "body", label: "コク" },
  { key: "aftertaste_score", field: "aftertaste", label: "後味" },
] as const;

export type TasteScoreKey = (typeof TASTE_SCORES)[number]["key"];

/** 抽出比率 1:N の表示(15g・240g → 「1:16」、15g・250g → 「1:16.7」) */
export function formatRatio(ratio: number | string | null): string {
  const n = Number(ratio);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const rounded = Math.round(n * 10) / 10;
  return `1:${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}`;
}

/** 粉量と湯量から、その場で抽出比率を求める(保存時は DB の生成列で計算する) */
export function calcRatio(doseG: number, waterG: number): number | null {
  if (!(doseG > 0) || !(waterG > 0)) return null;
  return Math.round((waterG / doseG) * 10) / 10;
}

/** 重量減少率(%)=(焙煎前 − 焙煎後)÷ 焙煎前 × 100(保存時は DB の生成列で計算する) */
export function calcWeightLoss(greenG: number, roastedG: number): number | null {
  if (!(greenG > 0) || !(roastedG > 0) || roastedG > greenG) return null;
  return Math.round(((greenG - roastedG) / greenG) * 1000) / 10;
}

export function formatPercent(value: number | string | null): string {
  const n = Number(value);
  return value === null || !Number.isFinite(n) ? "—" : `${n.toFixed(1)}%`;
}

/** 秒 → 「3:05」 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** 「3:05」「3分5秒」「185」(秒)を秒に直す。空なら null、読めなければ NaN */
export function parseDuration(input: string): number | null {
  const v = input.normalize("NFKC").trim();
  if (v === "") return null;
  let m = /^(\d{1,3}):([0-5]?\d)$/.exec(v);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = /^(?:(\d{1,3})分)?(?:([0-5]?\d)秒)?$/.exec(v);
  if (m && (m[1] || m[2])) return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
  if (/^\d{1,5}$/.test(v)) return Number(v);
  return Number.NaN;
}

export function formatGrams(value: number | string | null): string {
  const n = Number(value);
  if (value === null || !Number.isFinite(n)) return "—";
  return `${Number.isInteger(n) ? n : n.toFixed(1)}g`;
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return y && m && d ? `${y}年${m}月${d}日` : date;
}

/** 今日の日付(日本時間、YYYY-MM-DD) */
export function todayInTokyo(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
}

/** 焙煎条件の比較で並べる最大件数 */
export const COMPARE_LIMIT = 4;
