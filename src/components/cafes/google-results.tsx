import Form from "next/form";
import Link from "next/link";
import type { Cafe } from "@/lib/cafes/cafes";
import { type GooglePlace, isGooglePlacesConfigured, matchListedCafe, searchGooglePlaces } from "@/lib/cafes/google-places";
import { CoffeeDetailLine } from "./cafe-card";

export type GoogleParams = {
  query: string;
  pageToken?: string;
  minRating?: 4 | 4.5;
  openNow: boolean;
  coffeeShopOnly: boolean;
  listedOnly: boolean;
  sort: "relevance" | "rating" | "reviews";
};

/** URL の検索条件を読む(g が空なら null) */
export function readGoogleParams(get: (key: string) => string | undefined): GoogleParams | null {
  const query = get("g")?.slice(0, 80);
  if (!query) return null;
  const rating = get("gr");
  const sort = get("gs");
  const token = get("gp");
  return {
    query,
    pageToken: token && /^[\w\-.~=+/]{1,2000}$/.test(token) ? token : undefined,
    minRating: rating === "4" ? 4 : rating === "4.5" ? 4.5 : undefined,
    openNow: get("go") === "1",
    coffeeShopOnly: get("gc") === "1",
    listedOnly: get("gl") === "1",
    sort: sort === "rating" || sort === "reviews" ? sort : "relevance",
  };
}

function hrefFor(p: GoogleParams, pageToken?: string): string {
  const sp = new URLSearchParams({ g: p.query });
  if (p.minRating) sp.set("gr", String(p.minRating));
  if (p.openNow) sp.set("go", "1");
  if (p.coffeeShopOnly) sp.set("gc", "1");
  if (p.listedOnly) sp.set("gl", "1");
  if (p.sort !== "relevance") sp.set("gs", p.sort);
  if (pageToken) sp.set("gp", pageToken);
  return `/cafes?${sp}#google-results`;
}

const SELECT =
  "w-full appearance-none rounded-lg border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-coffee focus:outline-none";

type Props = { params: GoogleParams; cafes: readonly Cafe[]; signedIn: boolean };

/**
 * Google マップの検索結果を、アプリの中で珈琲の条件と合わせて見る。
 * Google の情報は保存せず、表示のたびに取得する。
 */
export async function GoogleResults({ params, cafes, signedIn }: Props) {
  if (!isGooglePlacesConfigured()) {
    return (
      <Frame query={params.query}>
        <p className="text-sm leading-relaxed text-ink-muted">
          Google マップの検索結果をアプリの中に出す機能は、準備中です。いまは「ウェブと SNS で探す」の「Google マップで探す」から、Google マップで直接お探しいただけます。
        </p>
      </Frame>
    );
  }
  if (!signedIn) {
    const next = `/cafes?${new URLSearchParams({ g: params.query })}`;
    return (
      <Frame query={params.query}>
        <p className="text-sm leading-relaxed text-ink-muted">Google マップの検索結果をアプリの中で見るには、ログインしてください。</p>
        <div>
          <Link href={`/login?${new URLSearchParams({ next })}`} className="text-sm text-coffee underline underline-offset-4">
            ログインする
          </Link>
        </div>
      </Frame>
    );
  }

  const result = await searchGooglePlaces(params);
  if (!result.ok) {
    return (
      <Frame query={params.query}>
        <p className="text-sm text-danger">{result.error}</p>
      </Frame>
    );
  }

  const rows = result.places.map((place) => ({ place, listed: matchListedCafe(place, cafes) }));
  const shown = (params.listedOnly ? rows.filter((r) => r.listed) : rows).toSorted((a, b) => {
    if (params.sort === "rating") return (b.place.rating ?? 0) - (a.place.rating ?? 0) || b.place.ratingCount - a.place.ratingCount;
    if (params.sort === "reviews") return b.place.ratingCount - a.place.ratingCount;
    return 0;
  });
  const listedCount = rows.filter((r) => r.listed).length;

  return (
    <Frame query={params.query}>
      <Form action="/cafes" className="flex flex-col gap-3">
        <input type="hidden" name="g" value={params.query} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="gr" className="text-xs tracking-[0.08em] text-ink-muted">
              Google の評価
            </label>
            <select id="gr" name="gr" defaultValue={params.minRating ? String(params.minRating) : ""} className={SELECT}>
              <option value="">評価を問わない</option>
              <option value="4">4.0 以上</option>
              <option value="4.5">4.5 以上</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="gs" className="text-xs tracking-[0.08em] text-ink-muted">
              並び順
            </label>
            <select id="gs" name="gs" defaultValue={params.sort === "relevance" ? "" : params.sort} className={SELECT}>
              <option value="">Google の検索順</option>
              <option value="rating">評価の高い順</option>
              <option value="reviews">口コミの多い順</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
          <Check name="gc" checked={params.coffeeShopOnly} label="コーヒーショップだけ(Google の分類)" />
          <Check name="go" checked={params.openNow} label="いま営業しているお店だけ" />
          <Check name="gl" checked={params.listedOnly} label="珈琲の情報を載せているお店だけ" />
        </div>
        <div>
          <button type="submit" className="rounded-full border border-coffee/30 px-5 py-2 text-xs tracking-[0.1em] text-coffee transition-colors hover:border-coffee">
            この条件で絞る
          </button>
        </div>
      </Form>

      <p className="border-b border-line pb-3 text-sm text-ink-muted" aria-live="polite">
        {shown.length}件
        {listedCount > 0 ? <span className="ml-2 text-xs">(うち COFFEE ROADS に載せているお店 {listedCount}件)</span> : null}
      </p>

      {shown.length === 0 ? (
        <p className="text-sm leading-relaxed text-ink-muted">
          条件に合うお店が見つかりませんでした。ことばを変えるか、条件を減らしてお試しください。
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map(({ place, listed }) => (
            <li key={place.id}>
              <PlaceCard place={place} listed={listed} />
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {params.pageToken ? (
          <Link href={hrefFor(params)} className="text-sm text-coffee underline underline-offset-4">
            最初の20件に戻る
          </Link>
        ) : (
          <span />
        )}
        {result.nextPageToken ? (
          <Link href={hrefFor(params, result.nextPageToken)} className="text-sm text-coffee underline underline-offset-4">
            次の20件を見る
          </Link>
        ) : null}
      </div>
      <p className="text-xs leading-relaxed text-ink-muted">
        店名・住所・評価は Google マップの情報で、COFFEE ROADS では保存も確認もしていません。焙煎度などの珈琲の情報は、COFFEE ROADS に載せているお店にだけ表示しています。
      </p>
      <p className="text-right text-xs text-ink-muted">
        {/* Google の利用規約で求められている帰属表示 */}
        <span className="font-sans tracking-normal">Google Maps</span> のデータを表示しています
      </p>
    </Frame>
  );
}

function Check({ name, checked, label }: { name: string; checked: boolean; label: string }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" name={name} value="1" defaultChecked={checked} className="accent-coffee" />
      {label}
    </label>
  );
}

const STATUS: Record<string, string> = {
  CLOSED_TEMPORARILY: "臨時休業中(Google の情報)",
  CLOSED_PERMANENTLY: "閉業(Google の情報)",
};

function PlaceCard({ place, listed }: { place: GooglePlace; listed: Cafe | null }) {
  const status = place.status ? STATUS[place.status] : undefined;
  return (
    <article className={`flex h-full flex-col gap-2.5 rounded-card border bg-paper p-5 ${listed ? "border-terracotta/50" : "border-line"}`}>
      <div className="flex flex-col gap-1">
        {place.typeLabel ? <p className="text-xs tracking-[0.08em] text-ink-muted">{place.typeLabel}</p> : null}
        <h3 className="heading-serif text-lg leading-snug text-coffee">{place.name}</h3>
        <p className="text-xs leading-relaxed text-ink-muted">{place.address}</p>
      </div>
      <p className="text-sm text-ink">
        {place.rating !== null ? (
          <>
            <span className="text-terracotta" aria-hidden="true">
              ★
            </span>{" "}
            <span className="font-mono">{place.rating.toFixed(1)}</span>
            <span className="ml-1 text-xs text-ink-muted">(口コミ {place.ratingCount.toLocaleString("ja-JP")}件)</span>
          </>
        ) : (
          <span className="text-xs text-ink-muted">評価はまだありません</span>
        )}
      </p>
      {status ? <p className="text-xs text-danger">{status}</p> : null}
      {listed ? (
        <div className="flex flex-col gap-2 rounded-lg bg-cream/70 p-3">
          <p className="text-xs text-terracotta">COFFEE ROADS に載せているお店です</p>
          <CoffeeDetailLine cafe={listed} />
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs">
        <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-coffee underline underline-offset-4">
          Google マップで開く<span className="sr-only">(新しいタブで開きます)</span>
        </a>
        {listed ? (
          <Link href={`/cafes/${listed.slug}`} className="text-coffee underline underline-offset-4">
            珈琲の情報を見る
          </Link>
        ) : null}
      </div>
    </article>
  );
}

function Frame({ query, children }: { query: string; children: React.ReactNode }) {
  return (
    <section id="google-results" aria-labelledby="google-results-title" className="flex scroll-mt-24 flex-col gap-5 rounded-card border border-line bg-paper px-5 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-1">
        <h2 id="google-results-title" className="heading-serif text-xl text-coffee">
          Google マップの結果
        </h2>
        <p className="text-sm text-ink-muted">
          検索したことば:<span className="ml-1 break-all text-coffee">{query}</span>
        </p>
      </div>
      {children}
    </section>
  );
}
