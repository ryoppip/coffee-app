import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CafeRow, Prefecture } from "@/types/database";
import { PREFECTURES, type ShopType } from "./labels";

/** 店舗データのキャッシュタグ。管理画面で更新したら updateTag で破棄する。 */
export const CAFES_TAG = "cafes";

export type Cafe = Pick<
  CafeRow,
  | "id"
  | "slug"
  | "name"
  | "prefecture"
  | "city"
  | "address"
  | "latitude"
  | "longitude"
  | "shop_types"
  | "description"
  | "features"
  | "business_hours"
  | "regular_holiday"
  | "website_url"
  | "instagram_url"
  | "source_name"
  | "source_url"
  | "source_checked_on"
  | "is_sample"
>;

const COLUMNS =
  "id, slug, name, prefecture, city, address, latitude, longitude, shop_types, description, features, business_hours, regular_holiday, website_url, instagram_url, source_name, source_url, source_checked_on, is_sample";

/** 公開中の店舗すべて(件数が少ないため一括で取得し、絞り込みはアプリ側で行う) */
export async function getPublishedCafes(): Promise<Cafe[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CAFES_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("cafes").select(COLUMNS).order("is_sample").order("prefecture").order("city").order("name");
  if (error) throw new Error(`店舗の取得に失敗しました: ${error.message}`);
  // 実在店舗を先に、県はサイト内の表記順(愛知・岐阜・三重・静岡)に並べる(sort は安定なので市区町村・店名の順は保たれる)
  return [...data].sort(
    (a, b) => Number(a.is_sample) - Number(b.is_sample) || PREFECTURES.indexOf(a.prefecture) - PREFECTURES.indexOf(b.prefecture),
  );
}

export async function getCafeBySlug(slug: string): Promise<Cafe | null> {
  const cafes = await getPublishedCafes();
  return cafes.find((c) => c.slug === slug) ?? null;
}

export type CafeFilters = { q?: string; prefecture?: Prefecture; city?: string; type?: ShopType };

function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

/** 店名・住所・説明・特徴のキーワード(空白区切りで AND)と、エリア・種別で絞り込む */
export function filterCafes(cafes: readonly Cafe[], filters: CafeFilters): Cafe[] {
  const words = filters.q ? normalize(filters.q).split(/\s+/).filter(Boolean).slice(0, 5) : [];
  return cafes.filter((c) => {
    if (filters.prefecture && c.prefecture !== filters.prefecture) return false;
    if (filters.city && c.city !== filters.city) return false;
    if (filters.type && !c.shop_types.includes(filters.type)) return false;
    if (words.length) {
      const haystack = normalize([c.name, c.prefecture, c.city, c.address, c.description, ...c.features].join(" "));
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    return true;
  });
}

/** 県ごとの市区町村(登録のある市区町村だけ) */
export function citiesByPrefecture(cafes: readonly Cafe[]): Record<Prefecture, string[]> {
  const result = Object.fromEntries(PREFECTURES.map((p) => [p, [] as string[]])) as Record<Prefecture, string[]>;
  for (const c of cafes) if (c.city && !result[c.prefecture].includes(c.city)) result[c.prefecture].push(c.city);
  for (const p of PREFECTURES) result[p].sort((a, b) => a.localeCompare(b, "ja"));
  return result;
}

/**
 * ログイン中のユーザーのお気に入り店舗の ID。未ログインなら null。
 * cookies() を読むため <Suspense> の内側で呼ぶこと。
 */
export const getFavoriteCafeIds = cache(async (): Promise<Set<string> | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("user_favorite_cafes").select("cafe_id").eq("user_id", user.id);
  if (error) throw new Error(`お気に入りの取得に失敗しました: ${error.message}`);
  return new Set(data.map((f) => f.cafe_id));
});
