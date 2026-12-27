// OpenStreetMap の登録から「未確認のお店」の初期データ(supabase/seeds/08_cafes_osm_*.sql)を作る。
//
// 実行: node scripts/generate-osm-cafes.mjs
//
// - Overpass API(キー不要)で東海4県のカフェ(amenity=cafe)とコーヒー豆の店(shop=coffee)を集める。
//   チェーン店や、カラオケ喫茶・漫画喫茶などは除く(条件は src/lib/cafes/osm.ts と同じ)。
// - 市区町村と町名は、位置から国土地理院の逆ジオコーダで求める(住所は多くが町名までの目安)。
// - すでに確認済みのお店(seeds 06・07)と近い位置(60m 未満)または同じ店名のものは入れない。
// - 出力する SQL は、確認済み(verified = true)にしたお店を上書きしない。
// データは © OpenStreetMap contributors(ODbL)。

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const UA = "COFFEE-ROADS/1.0 (cafe seed generator)";
const PREFS = [
  { name: "愛知県", iso: "JP-23", code: "23", file: "08_cafes_osm_aichi.sql" },
  { name: "岐阜県", iso: "JP-21", code: "21", file: "08_cafes_osm_gifu.sql" },
  { name: "三重県", iso: "JP-24", code: "24", file: "08_cafes_osm_mie.sql" },
  { name: "静岡県", iso: "JP-22", code: "22", file: "08_cafes_osm_shizuoka.sql" },
];

// src/lib/cafes/osm.ts から同じ条件を読み込む(二重管理を避ける)
const osmSource = readFileSync(here("../src/lib/cafes/osm.ts"), "utf8");
const pick = (name) => {
  const m = osmSource.match(new RegExp(`const ${name} =\\s*\\n?\\s*(/.*/[a-z]*);`));
  if (!m) throw new Error(`${name} が osm.ts に見つかりません`);
  return new Function(`return ${m[1]}`)();
};
const CHAIN = pick("CHAIN");
const NOT_COFFEE = pick("NOT_COFFEE");
const COFFEE_LIKE = pick("COFFEE_LIKE");

const normalize = (name) =>
  name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s()()「」『』・\-—_.,'’&]/g, "")
    .replace(/coffee|珈琲|コーヒー|roasters?|ロースター|cafe|café|カフェ/g, "");
const distance = (a, b) => {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const s =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

// 確認済みのお店(seeds 06・07 の実在店舗)
const verified = [];
for (const f of ["06_cafes.sql", "07_cafes_more.sql"]) {
  const sql = readFileSync(here(`../supabase/seeds/${f}`), "utf8");
  for (const m of sql.matchAll(/\('([a-z0-9-]+)', '((?:[^']|'')*)', '[^']*', '[^']*', '(?:[^']|'')*',\s*\n\s*([0-9.]+), ([0-9.]+),/g)) {
    if (m[1].startsWith("sample-")) continue;
    verified.push({ name: m[2].replace(/''/g, "'"), key: normalize(m[2]), lat: Number(m[3]), lon: Number(m[4]) });
  }
}
console.log(`確認済みのお店: ${verified.length}件`);

// 国土地理院の市区町村コード表
const muniText = await (await fetch("https://maps.gsi.go.jp/js/muni.js", { headers: { "User-Agent": UA } })).text();
const munis = new Map();
for (const m of muniText.matchAll(/MUNI_ARRAY\["(\d+)"\]\s*=\s*'([^']*)'/g)) {
  const [, , , city] = m[2].split(",");
  if (city) munis.set(m[1].padStart(5, "0"), city.replace(/[\s\u3000]/g, ""));
}

async function reverse(lat, lon) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(`https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lon}`, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(10000),
      });
      const j = await r.json();
      if (!j.results) return null;
      const code = j.results.muniCd.padStart(5, "0");
      return { code, city: munis.get(code) ?? "", town: /^[－−-]$/.test(j.results.lv01Nm) ? "" : j.results.lv01Nm };
    } catch {
      await new Promise((s) => setTimeout(s, 500));
    }
  }
  return null;
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const url = (v) => (v && /^https?:\/\/\S+$/i.test(v.trim()) && v.length <= 500 ? v.trim() : null);
const insta = (t) => {
  const raw = (t["contact:instagram"] ?? t.instagram ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\/(www\.)?instagram\.com\/\S+$/i.test(raw)) return raw;
  const h = raw.replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(h) ? `https://www.instagram.com/${h}/` : null;
};
const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });

let grand = 0;
for (const pref of PREFS) {
  const query = `[out:json][timeout:120];area["ISO3166-2"="${pref.iso}"]->.a;(nwr["amenity"="cafe"](area.a);nwr["shop"="coffee"](area.a););out tags center;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: new URLSearchParams({ data: query }),
    headers: { "User-Agent": UA },
  });
  if (!res.ok) throw new Error(`Overpass API ${res.status}`);
  const elements = (await res.json()).elements;

  const picked = [];
  let skippedDup = 0;
  for (const e of elements) {
    const t = e.tags ?? {};
    const name = (t.name ?? t["name:ja"] ?? "").trim();
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (!name || name.length > 200 || lat === undefined || lon === undefined) continue;
    const label = `${name} ${t["name:en"] ?? ""}`;
    if (t.brand || t["brand:wikidata"] || CHAIN.test(label) || NOT_COFFEE.test(name)) continue;
    const isShop = t.shop === "coffee";
    if (!isShop && !/coffee/.test(t.cuisine ?? "") && !COFFEE_LIKE.test(label)) continue;
    const key = normalize(name);
    const p = { lat, lon };
    if (verified.some((v) => (key.length >= 2 && v.key === key) || distance(v, p) < 60)) {
      skippedDup++;
      continue;
    }
    picked.push({ e, t, name, lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 });
  }

  const places = await mapLimit(picked, 6, (c) => reverse(c.lat, c.lon));
  const rows = [];
  picked.forEach((c, i) => {
    const place = places[i];
    if (place && !place.code.startsWith(pref.code)) return; // 県境の外
    const city = place?.city ?? "";
    const number = [c.t["addr:block_number"], c.t["addr:housenumber"]].filter(Boolean).join("-");
    const full = (c.t["addr:full"] ?? "").trim();
    const address = full.startsWith(pref.name) ? full : `${pref.name}${city}${place?.town ?? ""}${number}`;
    const ref = `${c.e.type}/${c.e.id}`;
    rows.push(
      `(${q(`osm-${c.e.type[0]}${c.e.id}`)}, ${q(c.name)}, ${q(pref.name)}, ${q(city)}, ${q(address)}, ${c.lat}, ${c.lon}, ` +
        `${q(url(c.t.website ?? c.t["contact:website"] ?? c.t.url))}, ${q(insta(c.t))}, ` +
        `'OpenStreetMap(© OpenStreetMap contributors)', ${q(`https://www.openstreetmap.org/${ref}`)}, '${today}', ${q(ref)})`,
    );
  });

  const sql = `-- 未確認のお店(${pref.name}):OpenStreetMap の登録をもとにしたもの
--
-- scripts/generate-osm-cafes.mjs で ${today} に作成(${rows.length}件)。データは © OpenStreetMap contributors(ODbL)。
-- - 画面では「未確認」と表示する(verified = false)。営業しているか、住所が正しいかは確かめていない。
-- - 住所は、位置から国土地理院の逆ジオコーダで求めた目安(多くは町名まで)。
-- - 確認済みのお店と近い位置・同じ店名のものは除いている(${skippedDup}件)。
-- - 管理画面で確かめて「確認済み」にしたお店は、この SQL を実行し直しても上書きしない。
-- 20261227010000_cafes_verified.sql の後に実行する。何度実行しても同じ結果になる。

insert into public.cafes (
  slug, name, prefecture, city, address, latitude, longitude, website_url, instagram_url,
  source_name, source_url, source_checked_on, osm_ref, is_sample, status, verified
)
select v.slug, v.name, v.prefecture, v.city, v.address, v.latitude, v.longitude, v.website_url, v.instagram_url,
  v.source_name, v.source_url, v.source_checked_on::date, v.osm_ref, false, 'published', false
from (values
${rows.join(",\n")}
) as v (slug, name, prefecture, city, address, latitude, longitude, website_url, instagram_url,
  source_name, source_url, source_checked_on, osm_ref)
on conflict (slug) do update set
  name = excluded.name,
  city = excluded.city,
  address = excluded.address,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  website_url = excluded.website_url,
  instagram_url = excluded.instagram_url,
  source_checked_on = excluded.source_checked_on,
  updated_at = now()
where public.cafes.verified = false;
`;
  writeFileSync(here(`../supabase/seeds/${pref.file}`), sql);
  console.log(`${pref.name}: ${rows.length}件(確認済みと重なる ${skippedDup}件を除外)→ ${pref.file}`);
  grand += rows.length;
}
console.log(`合計 ${grand}件`);
