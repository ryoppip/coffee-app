import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CafeRow } from "@/types/database";
import { PREFECTURES } from "./labels";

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
  | "verified"
  | "roast_levels"
  | "origins"
  | "brew_methods"
  | "services"
>;

const BASE_COLUMNS =
  "id, slug, name, prefecture, city, address, latitude, longitude, shop_types, description, features, business_hours, regular_holiday, website_url, instagram_url, source_name, source_url, source_checked_on, is_sample, verified";
const DETAIL_COLUMNS = `${BASE_COLUMNS}, roast_levels, origins, brew_methods, services` as const;

/** 珈琲の細かい情報の列(マイグレーション 20261228010000 で追加)。未適用の DB では空として扱う */
const NO_DETAILS = { roast_levels: [], origins: [], brew_methods: [], services: [] } satisfies Pick<
  Cafe,
  "roast_levels" | "origins" | "brew_methods" | "services"
>;

/** 一覧での並び順:確認済みの実在店舗 → 未確認(OpenStreetMap)→ サンプル */
function group(c: Pick<Cafe, "is_sample" | "verified">): number {
  if (c.is_sample) return 2;
  return c.verified ? 0 : 1;
}

// Supabase(PostgREST)は1回の取得で返す行数に上限(既定 1000 行)があるため、分けて読む
const PAGE = 1000;

/** 公開中の店舗すべて(絞り込みはアプリ側で行う。数千件程度までを想定) */
export async function getPublishedCafes(): Promise<Cafe[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CAFES_TAG);

  const supabase = createSupabasePublicClient();
  if (!supabase) return [];
  const page = (columns: string, from: number) =>
    supabase
      .from("cafes")
      .select(columns)
      .order("is_sample")
      .order("prefecture")
      .order("city")
      .order("name")
      .order("id")
      .range(from, from + PAGE - 1)
      .overrideTypes<Cafe[], { merge: false }>();

  let columns: string = DETAIL_COLUMNS;
  const rows: Cafe[] = [];
  for (let from = 0; ; from += PAGE) {
    let { data, error } = await page(columns, from);
    // 42703 = 列がない(珈琲の細かい情報のマイグレーションがまだ実行されていない)
    if (error?.code === "42703" && columns === DETAIL_COLUMNS) {
      columns = BASE_COLUMNS;
      ({ data, error } = await page(columns, from));
    }
    if (error || !data) throw new Error(`店舗の取得に失敗しました: ${error?.message ?? "不明なエラー"}`);
    rows.push(...data.map((c) => (columns === BASE_COLUMNS ? { ...c, ...NO_DETAILS } : c)));
    if (data.length < PAGE) break;
  }
  // 確認済みの実在店舗を先に、県はサイト内の表記順(愛知・岐阜・三重・静岡)に並べる(sort は安定なので市区町村・店名の順は保たれる)
  return rows.sort((a, b) => group(a) - group(b) || PREFECTURES.indexOf(a.prefecture) - PREFECTURES.indexOf(b.prefecture));
}

export async function getCafeBySlug(slug: string): Promise<Cafe | null> {
  const cafes = await getPublishedCafes();
  return cafes.find((c) => c.slug === slug) ?? null;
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
