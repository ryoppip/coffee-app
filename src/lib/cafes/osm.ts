import "server-only";
import { z } from "zod";
import type { CafeCandidateKind, Prefecture } from "@/types/database";

/**
 * OpenStreetMap(Overpass API)から、お店の候補を集める。
 * データは © OpenStreetMap contributors(ODbL)。画面には必ず出典を表示する。
 * 集めた候補は管理者が確かめるまで公開しない。
 */

export const OSM_ATTRIBUTION = "© OpenStreetMap contributors(ODbL)";
export const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "COFFEE-ROADS/1.0 (cafe candidates import)";

const ISO_CODE: Record<Prefecture, string> = {
  愛知県: "JP-23",
  岐阜県: "JP-21",
  三重県: "JP-24",
  静岡県: "JP-22",
};
const PREF_CODE: Record<Prefecture, string> = { 愛知県: "23", 岐阜県: "21", 三重県: "24", 静岡県: "22" };

export type OsmCandidate = {
  osm_type: "node" | "way" | "relation";
  osm_id: number;
  name: string;
  kind: CafeCandidateKind;
  latitude: number;
  longitude: number;
  website_url: string | null;
  instagram_url: string | null;
  /** OpenStreetMap に書かれた住所(なければ空) */
  osm_address: string;
  tags: Record<string, string>;
};

export function osmUrl(type: string, id: number): string {
  return `https://www.openstreetmap.org/${type}/${id}`;
}

const overpassSchema = z.object({
  elements: z.array(
    z.object({
      type: z.enum(["node", "way", "relation"]),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: z.object({ lat: z.number(), lon: z.number() }).optional(),
      tags: z.record(z.string(), z.string()).optional(),
    }),
  ),
});

/** 全国チェーンなど、個人店の候補から外す店名(brand タグがない場合の補助) */
const CHAIN =
  /スターバックス|starbucks|ドトール|doutor|コメダ|komeda|タリーズ|tully|サンマルク|st-?marc|エクセルシオール|excelsior|上島珈琲|星乃珈琲|星野珈琲|珈琲屋らんぷ|ベローチェ|veloce|カフェ・?ド・?クリエ|プロント|pronto|ブルーボトル|blue bottle|猿田彦珈琲|倉式珈琲|高倉町珈琲|元町珈琲|やなか珈琲|むさしの森珈琲|ルノアール|セガフレード|segafredo|シアトルズベスト|seattle'?s best|ミスタードーナツ|マクドナルド|モスバーガー|ガスト|ジョイフル|ブロンコビリー|コンパル|支留比亜|カフェ・?ベローチェ|コナズ珈琲|珈琲所 ?コメダ|カフェレスト ?ジョイ|nescafe|ネスカフェ/i;

/** コーヒーを楽しむ店ではないもの(カラオケ喫茶・漫画喫茶など) */
const NOT_COFFEE = /カラオケ|漫画|マンガ|まんが|コミック|ネットカフェ|インターネット|メイド|ゲーム/i;

/** カフェ(amenity=cafe)のうち、コーヒーを中心にしていそうな店 */
const COFFEE_LIKE = /珈琲|コーヒー|ｺｰﾋｰ|coffee|caffe|café|cafe|カフェ|喫茶|roast|ロースト|焙煎|espresso|エスプレッソ|beans?|ビーンズ|豆/i;

function pickUrl(value: string | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  return /^https?:\/\/\S+$/i.test(v) && v.length <= 500 ? v : null;
}

function pickInstagram(tags: Record<string, string>): string | null {
  const raw = (tags["contact:instagram"] ?? tags.instagram ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\/(www\.)?instagram\.com\/\S+$/i.test(raw)) return raw;
  const handle = raw.replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : null;
}

function osmAddress(tags: Record<string, string>): string {
  if (tags["addr:full"]) return tags["addr:full"].trim();
  const parts = [
    tags["addr:province"],
    tags["addr:county"],
    tags["addr:city"],
    tags["addr:suburb"],
    tags["addr:quarter"],
    tags["addr:neighbourhood"],
  ].filter(Boolean);
  const number = [tags["addr:block_number"], tags["addr:housenumber"]].filter(Boolean).join("-");
  return (parts.join("") + number).trim();
}

/** Overpass API で、県内のカフェ・コーヒー豆の店を集める */
export async function fetchOsmCandidates(prefecture: Prefecture): Promise<OsmCandidate[]> {
  const query = `[out:json][timeout:90];
area["ISO3166-2"="${ISO_CODE[prefecture]}"]->.a;
(nwr["amenity"="cafe"](area.a); nwr["shop"="coffee"](area.a););
out tags center;`;
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    body: new URLSearchParams({ data: query }),
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(100_000),
  });
  if (!res.ok) throw new Error(`Overpass API: ${res.status}`);
  const parsed = overpassSchema.parse(await res.json());

  const result: OsmCandidate[] = [];
  for (const e of parsed.elements) {
    const tags = e.tags ?? {};
    const name = (tags.name ?? tags["name:ja"] ?? "").trim();
    if (!name || name.length > 200) continue;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    // チェーン店は外す(brand タグ、または店名で判断)
    if (tags.brand || tags["brand:wikidata"] || CHAIN.test(`${name} ${tags["name:en"] ?? ""}`)) continue;
    if (NOT_COFFEE.test(name)) continue;
    const kind: CafeCandidateKind = tags.shop === "coffee" ? "coffee_shop" : "cafe";
    if (kind === "cafe" && !/coffee/.test(tags.cuisine ?? "") && !COFFEE_LIKE.test(`${name} ${tags["name:en"] ?? ""}`)) continue;
    result.push({
      osm_type: e.type,
      osm_id: e.id,
      name,
      kind,
      latitude: Math.round(lat * 1e6) / 1e6,
      longitude: Math.round(lon * 1e6) / 1e6,
      website_url: pickUrl(tags.website ?? tags["contact:website"] ?? tags.url),
      instagram_url: pickInstagram(tags),
      osm_address: osmAddress(tags),
      tags,
    });
  }
  return result;
}

// ------------------------------------------------------------------ 位置から市区町村・町名を求める(国土地理院)

const reverseSchema = z.object({
  results: z.object({ muniCd: z.string(), lv01Nm: z.string() }).optional(),
});

let muniCache: Map<string, { prefecture: string; city: string }> | null = null;

/** 国土地理院の市区町村コード表(地理院地図の muni.js)を読み込む */
async function loadMunicipalities(): Promise<Map<string, { prefecture: string; city: string }>> {
  if (muniCache) return muniCache;
  const res = await fetch("https://maps.gsi.go.jp/js/muni.js", { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`muni.js: ${res.status}`);
  const text = await res.text();
  const map = new Map<string, { prefecture: string; city: string }>();
  for (const m of text.matchAll(/MUNI_ARRAY\["(\d+)"\]\s*=\s*'([^']*)'/g)) {
    const [, prefecture, , city] = m[2].split(",");
    if (prefecture && city) map.set(m[1].padStart(5, "0"), { prefecture, city: city.replace(/[\s\u3000]/g, "") });
  }
  muniCache = map;
  return map;
}

export type ReverseResult = { city: string; town: string; inPrefecture: boolean } | null;

/** 位置から市区町村名と町名を求める。見つからなければ null */
export async function reverseGeocode(prefecture: Prefecture, lat: number, lon: number): Promise<ReverseResult> {
  try {
    const [munis, res] = await Promise.all([
      loadMunicipalities(),
      fetch(`https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lon}`, {
        signal: AbortSignal.timeout(10_000),
      }),
    ]);
    if (!res.ok) return null;
    const parsed = reverseSchema.safeParse(await res.json());
    const r = parsed.success ? parsed.data.results : undefined;
    if (!r) return null;
    const code = r.muniCd.padStart(5, "0");
    const muni = munis.get(code);
    if (!muni) return null;
    return { city: muni.city, town: /^[－−-]$/.test(r.lv01Nm) ? "" : r.lv01Nm, inPrefecture: code.startsWith(PREF_CODE[prefecture]) };
  } catch {
    return null;
  }
}

/** 同時に動かす数を limit 個までにして、順番に処理する */
export async function mapWithLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

/** 店名を比べやすい形にする(全角・半角、空白、記号の違いをならす) */
export function normalizeShopName(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s()()「」『』・\-—_.,'’&]/g, "")
    .replace(/coffee|珈琲|コーヒー|roasters?|ロースター|cafe|café|カフェ/g, "");
}

/** 2点間のおおよその距離(メートル) */
export function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
