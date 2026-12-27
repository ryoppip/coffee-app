import "server-only";

import { z } from "zod";
import type { Cafe } from "./cafes";
import { distanceMeters, normalizeShopName } from "./osm";

/**
 * Google Places API (New) の Text Search。
 *
 * 利用規約により、Google の情報(店名・住所・評価など)は保存せず、表示のたびに取得する
 * (キャッシュもしない)。Google の地図以外の地図には載せない。表示には Google Maps の帰属表示を付ける。
 * API キーはサーバーの環境変数 GOOGLE_MAPS_API_KEY だけに置き、ブラウザには渡さない。
 */

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.businessStatus",
  "places.primaryTypeDisplayName",
  "nextPageToken",
].join(",");

export function isGooglePlacesConfigured(): boolean {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

const placeSchema = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }).optional(),
  formattedAddress: z.string().optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }).optional(),
  rating: z.number().optional(),
  userRatingCount: z.number().optional(),
  googleMapsUri: z.string().optional(),
  businessStatus: z.string().optional(),
  primaryTypeDisplayName: z.object({ text: z.string() }).optional(),
});

const responseSchema = z.object({
  places: z.array(placeSchema).optional(),
  nextPageToken: z.string().optional(),
});

export type GooglePlace = {
  id: string;
  name: string;
  address: string;
  location: { latitude: number; longitude: number } | null;
  rating: number | null;
  ratingCount: number;
  mapsUrl: string;
  /** OPERATIONAL / CLOSED_TEMPORARILY / CLOSED_PERMANENTLY */
  status: string | null;
  typeLabel: string | null;
};

export type GoogleSearchOptions = {
  query: string;
  pageToken?: string;
  /** 評価がこれ以上のお店だけ(Google 側で絞る) */
  minRating?: number;
  /** 今営業しているお店だけ */
  openNow?: boolean;
  /** Google の分類が「コーヒーショップ」のお店だけ */
  coffeeShopOnly?: boolean;
};

export type GoogleSearchResult =
  | { ok: true; places: GooglePlace[]; nextPageToken: string | null }
  | { ok: false; error: string };

export async function searchGooglePlaces(options: GoogleSearchOptions): Promise<GoogleSearchResult> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return { ok: false, error: "Google の検索は準備中です。" };

  const body: Record<string, unknown> = {
    textQuery: options.query,
    languageCode: "ja",
    regionCode: "JP",
    pageSize: 20,
  };
  if (options.pageToken) body.pageToken = options.pageToken;
  if (options.minRating) body.minRating = options.minRating;
  if (options.openNow) body.openNow = true;
  if (options.coffeeShopOnly) {
    body.includedType = "coffee_shop";
    body.strictTypeFiltering = true;
  }

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELD_MASK },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { ok: false, error: "Google に接続できませんでした。時間をおいて再度お試しください。" };
  }
  if (!res.ok) {
    // キーや請求の設定の誤りは運営者が直すもの。画面には詳しい理由を出さず、サーバーのログに残す
    console.error("Google Places Text Search failed", res.status, (await res.text()).slice(0, 500));
    return {
      ok: false,
      error: res.status === 429 ? "いまは Google の検索が混み合っています。少し時間をおいてお試しください。" : "Google の検索結果を読み込めませんでした。",
    };
  }
  const parsed = responseSchema.safeParse(await res.json());
  if (!parsed.success) return { ok: false, error: "Google の検索結果を読み込めませんでした。" };

  return {
    ok: true,
    nextPageToken: parsed.data.nextPageToken ?? null,
    places: (parsed.data.places ?? []).map((p) => ({
      id: p.id,
      name: p.displayName?.text ?? "(名前なし)",
      address: (p.formattedAddress ?? "").replace(/^日本、\s*(〒\d{3}-\d{4}\s*)?/, ""),
      location: p.location ?? null,
      rating: p.rating ?? null,
      ratingCount: p.userRatingCount ?? 0,
      mapsUrl: p.googleMapsUri ?? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(p.id)}`,
      status: p.businessStatus ?? null,
      typeLabel: p.primaryTypeDisplayName?.text ?? null,
    })),
  };
}

/** Google の結果と、COFFEE ROADS に載せているお店を結びつける(店名が近く、300m 以内) */
export function matchListedCafe(place: GooglePlace, cafes: readonly Cafe[]): Cafe | null {
  const name = normalizeShopName(place.name);
  if (!name || !place.location) return null;
  let best: { cafe: Cafe; d: number } | null = null;
  for (const cafe of cafes) {
    if (!cafe.verified || cafe.is_sample || cafe.latitude === null || cafe.longitude === null) continue;
    const other = normalizeShopName(cafe.name);
    if (!other || !(other.includes(name) || name.includes(other))) continue;
    const d = distanceMeters(place.location, { latitude: cafe.latitude, longitude: cafe.longitude });
    if (d <= 300 && (!best || d < best.d)) best = { cafe, d };
  }
  return best?.cafe ?? null;
}
