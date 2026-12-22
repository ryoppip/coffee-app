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
