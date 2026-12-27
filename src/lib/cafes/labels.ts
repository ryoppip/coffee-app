import type { Prefecture } from "@/types/database";

export const PREFECTURES = ["愛知県", "岐阜県", "三重県", "静岡県"] as const satisfies readonly Prefecture[];

export function isPrefecture(value: unknown): value is Prefecture {
  return typeof value === "string" && (PREFECTURES as readonly string[]).includes(value);
}

export const SHOP_TYPES = [
  { value: "specialty", label: "スペシャルティ" },
  { value: "roaster", label: "自家焙煎・ロースター" },
  { value: "stand", label: "コーヒースタンド" },
  { value: "unique_cafe", label: "個性派カフェ" },
] as const;

export type ShopType = (typeof SHOP_TYPES)[number]["value"];

export function isShopType(value: unknown): value is ShopType {
  return SHOP_TYPES.some((t) => t.value === value);
}

export function shopTypeLabel(value: string): string {
  return SHOP_TYPES.find((t) => t.value === value)?.label ?? value;
}

/** Google マップの経路検索(API キー不要の URL)。位置がなければ住所で探す */
export function directionsUrl(cafe: { latitude: number | null; longitude: number | null; address: string; name: string }): string {
  const destination =
    cafe.latitude !== null && cafe.longitude !== null ? `${cafe.latitude},${cafe.longitude}` : `${cafe.name} ${cafe.address}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function formatCheckedOn(date: string | null): string | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${y}年${m}月${d}日`;
}

/** 焙煎度(テイスティング記録の8段階を、お店の紹介向けに4つにまとめたもの) */
export const ROAST_LEVELS = [
  { value: "light", label: "浅煎り" },
  { value: "medium", label: "中煎り" },
  { value: "medium_dark", label: "中深煎り" },
  { value: "dark", label: "深煎り" },
] as const;

export const BREW_METHODS = [
  { value: "hand_drip", label: "ハンドドリップ" },
  { value: "espresso", label: "エスプレッソ" },
  { value: "siphon", label: "サイフォン" },
  { value: "nel_drip", label: "ネルドリップ" },
  { value: "french_press", label: "フレンチプレス" },
  { value: "aeropress", label: "エアロプレス" },
  { value: "cold_brew", label: "水出し" },
] as const;

export const SERVICES = [
  { value: "beans", label: "豆の販売" },
  { value: "online_shop", label: "オンラインショップ" },
  { value: "takeout", label: "テイクアウト" },
  { value: "eat_in", label: "店内で飲める" },
  { value: "roast_to_order", label: "好みに合わせた焙煎" },
  { value: "drip_bag", label: "ドリップバッグ" },
  { value: "equipment", label: "器具の販売" },
  { value: "workshop", label: "教室・セミナー" },
] as const;

export type RoastLevel = (typeof ROAST_LEVELS)[number]["value"];
export type BrewMethod = (typeof BREW_METHODS)[number]["value"];
export type Service = (typeof SERVICES)[number]["value"];

type Option = { readonly value: string; readonly label: string };

function isIn<T extends Option>(options: readonly T[]) {
  return (value: unknown): value is T["value"] => typeof value === "string" && options.some((o) => o.value === value);
}

export const isRoastLevel = isIn(ROAST_LEVELS);
export const isBrewMethod = isIn(BREW_METHODS);
export const isService = isIn(SERVICES);

function labelOf(options: readonly Option[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export const roastLabel = (v: string) => labelOf(ROAST_LEVELS, v);
export const brewLabel = (v: string) => labelOf(BREW_METHODS, v);
export const serviceLabel = (v: string) => labelOf(SERVICES, v);

/** 決まった並び順に揃える(DB の配列の並びに関わらず、表示を安定させる) */
export function inOrder(options: readonly Option[], values: readonly string[]): string[] {
  return options.map((o) => o.value).filter((v) => values.includes(v));
}
