import "server-only";

import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RoastLevel as RecordRoastLevel, TastingNoteRow } from "@/types/database";
import type { Cafe } from "./cafes";
import { ROAST_LEVELS, type RoastLevel, roastLabel } from "./labels";

/** テイスティング記録の8段階を、お店の紹介で使う4つにまとめる */
const ROAST_GROUP: Record<RecordRoastLevel, RoastLevel> = {
  light: "light",
  cinnamon: "light",
  medium: "medium",
  high: "medium",
  city: "medium_dark",
  full_city: "medium_dark",
  french: "dark",
  italian: "dark",
};

/** 記録の産地(自由入力)を、お店の「豆の産地」の表記にそろえるための対応表 */
const COUNTRIES: readonly (readonly [string, ...string[]])[] = [
  ["エチオピア", "ethiopia"],
  ["ケニア", "kenya"],
  ["ブラジル", "brazil"],
  ["コロンビア", "colombia"],
  ["グアテマラ", "guatemala"],
  ["コスタリカ", "costa rica"],
  ["パナマ", "panama"],
  ["ルワンダ", "rwanda"],
  ["ブルンジ", "burundi"],
  ["タンザニア", "tanzania", "キリマンジャロ"],
  ["インドネシア", "indonesia", "マンデリン", "スマトラ"],
  ["ペルー", "peru"],
  ["ホンジュラス", "honduras"],
  ["エルサルバドル", "el salvador"],
  ["ニカラグア", "nicaragua"],
  ["メキシコ", "mexico"],
  ["イエメン", "yemen", "モカ"],
  ["ボリビア", "bolivia"],
  ["ウガンダ", "uganda"],
  ["ジャマイカ", "jamaica", "ブルーマウンテン"],
  ["東ティモール", "timor"],
  ["ミャンマー", "myanmar"],
  ["ベトナム", "vietnam"],
  ["中国", "china", "雲南"],
];

function countryOf(text: string | null): string | null {
  if (!text) return null;
  const t = text.normalize("NFKC").toLowerCase();
  // 「インド」は「インドネシア」と取り違えないよう、ほかの国を先に調べてから最後に見る
  const hit = COUNTRIES.find((names) => names.some((n) => t.includes(n.toLowerCase())));
  if (hit) return hit[0];
  return /インド|india/.test(t) ? "インド" : null;
}

type Note = Pick<TastingNoteRow, "roast_level" | "country" | "overall_score" | "cafe_id">;

/** 総合評価をおすすめの重みに。5→2、4→1、3→0、2→-1、1→-2。評価なしは「飲んだ」として少しだけ数える */
function weightOf(note: Note): number {
  return note.overall_score === null ? 0.5 : note.overall_score - 3;
}

export type TasteProfile = {
  noteCount: number;
  /** 好みの焙煎度(重みの大きい順、重みが正のものだけ) */
  roasts: { value: RoastLevel; weight: number }[];
  /** 好みの産地(重みの大きい順、重みが正のものだけ) */
  origins: { name: string; weight: number }[];
  /** 記録に結びつけたお店(おすすめからは外す) */
  recordedCafeIds: Set<string>;
};

export function buildTasteProfile(notes: readonly Note[]): TasteProfile {
  const roastWeights = new Map<RoastLevel, number>();
  const originWeights = new Map<string, number>();
  const recordedCafeIds = new Set<string>();
  for (const note of notes) {
    const w = weightOf(note);
    if (note.roast_level) {
      const g = ROAST_GROUP[note.roast_level];
      roastWeights.set(g, (roastWeights.get(g) ?? 0) + w);
    }
    const country = countryOf(note.country);
    if (country) originWeights.set(country, (originWeights.get(country) ?? 0) + w);
    if (note.cafe_id) recordedCafeIds.add(note.cafe_id);
  }
  const positive = <K,>(m: Map<K, number>) => [...m].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]);
  return {
    noteCount: notes.length,
    roasts: positive(roastWeights).map(([value, weight]) => ({ value, weight })),
    origins: positive(originWeights).map(([name, weight]) => ({ name, weight })),
    recordedCafeIds,
  };
}

/**
 * ログイン中のユーザーの好み(テイスティング記録から)。未ログインなら null。
 * cookies() を読むため <Suspense> の内側で呼ぶこと。
 */
export const getTasteProfile = cache(async (): Promise<TasteProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("tasting_notes")
    .select("roast_level, country, overall_score, cafe_id")
    .eq("user_id", user.id)
    .order("tasted_on", { ascending: false })
    .limit(500);
  if (error) throw new Error(`テイスティング記録の取得に失敗しました: ${error.message}`);
  return buildTasteProfile(data);
});

export type Recommendation = { cafe: Cafe; score: number; reasons: string[] };

/** 好みの焙煎度・産地を扱っている確認済みのお店を、合う順に並べる */
export function recommendCafes(cafes: readonly Cafe[], profile: TasteProfile, limit = 6): Recommendation[] {
  if (profile.roasts.length === 0 && profile.origins.length === 0) return [];
  const result: Recommendation[] = [];
  for (const cafe of cafes) {
    if (!cafe.verified || cafe.is_sample || profile.recordedCafeIds.has(cafe.id)) continue;
    let score = 0;
    const reasons: string[] = [];
    const roasts = profile.roasts.filter((r) => cafe.roast_levels.includes(r.value));
    if (roasts.length > 0) {
      score += roasts.reduce((s, r) => s + r.weight, 0);
      const names = ROAST_LEVELS.filter((l) => roasts.some((r) => r.value === l.value)).map((l) => roastLabel(l.value));
      reasons.push(`${names.join("・")}の豆があります`);
    }
    const origins = profile.origins.filter((o) => cafe.origins.includes(o.name));
    if (origins.length > 0) {
      score += origins.reduce((s, o) => s + o.weight, 0) * 0.8;
      reasons.push(`${origins.slice(0, 3).map((o) => o.name).join("・")}の豆を扱っていました`);
    }
    if (score > 0) result.push({ cafe, score, reasons });
  }
  return result.sort((a, b) => b.score - a.score).slice(0, limit);
}
