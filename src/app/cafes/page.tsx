import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { CafeExplorer, type ExplorerCafe } from "@/components/cafes/cafe-explorer";
import { GoogleResults, readGoogleParams } from "@/components/cafes/google-results";
import { RecommendedCafes } from "@/components/cafes/recommended-cafes";
import { WebSearchPanel } from "@/components/cafes/web-search-panel";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentUser } from "@/lib/auth/dal";
import { isGooglePlacesConfigured } from "@/lib/cafes/google-places";
import { type CafeFilters, citiesByPrefecture, filterCafes, getFavoriteCafeIds, getPublishedCafes, originsInUse } from "@/lib/cafes/cafes";
import {
  BREW_METHODS,
  PREFECTURES,
  ROAST_LEVELS,
  SERVICES,
  SHOP_TYPES,
  brewLabel,
  isBrewMethod,
  isPrefecture,
  isRoastLevel,
  isService,
  isShopType,
  roastLabel,
  serviceLabel,
  shopTypeLabel,
} from "@/lib/cafes/labels";

export const metadata: Metadata = {
  title: "カフェ・ロースター",
  description: "愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店、自家焙煎店、コーヒースタンド、ロースターを探す。",
};

export default function CafesPage({ searchParams }: PageProps<"/cafes">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <SectionHeading
        as="h1"
        eyebrow="カフェ・ロースター"
        title="一杯に、会いにいく"
        description="愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店や自家焙煎店、コーヒースタンド、ロースターを探せます。Google や Instagram などでも、そのまま探せます。"
      />
      <Suspense fallback={<LoadingState label="お店を探しています" />}>
        <Results searchParams={searchParams} />
      </Suspense>
      <SourcePolicy />
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed.slice(0, 60) : undefined;
}

const SELECT =
  "w-full appearance-none rounded-lg border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-coffee focus:outline-none";

async function Results({ searchParams }: Pick<PageProps<"/cafes">, "searchParams">) {
  const params = await searchParams;
  const [all, user, favoriteIds] = await Promise.all([getPublishedCafes(), getCurrentUser(), getFavoriteCafeIds()]);
  const cities = citiesByPrefecture(all);
  const origins = originsInUse(all);

  const q = first(params.q);
  const prefParam = first(params.prefecture);
  const cityParam = first(params.city);
  const typeParam = first(params.type);
  const roastParam = first(params.roast);
  const brewParam = first(params.brew);
  const serviceParam = first(params.service);
  const originParam = first(params.origin);
  // 市区町村はその県と食い違わないときだけ使う(県を変えて探し直したときは県を優先する)
  const cityOf = cityParam ? PREFECTURES.find((p) => cities[p].includes(cityParam)) : undefined;
  const cityPref = cityOf && (!isPrefecture(prefParam) || prefParam === cityOf) ? cityOf : undefined;
  const filters: CafeFilters = {
    q,
    prefecture: cityPref ?? (isPrefecture(prefParam) ? prefParam : undefined),
    city: cityPref ? cityParam : undefined,
    type: isShopType(typeParam) ? typeParam : undefined,
    verifiedOnly: first(params.verified) === "1",
    roast: isRoastLevel(roastParam) ? roastParam : undefined,
    brew: isBrewMethod(brewParam) ? brewParam : undefined,
    service: isService(serviceParam) ? serviceParam : undefined,
    origin: originParam && origins.includes(originParam) ? originParam : undefined,
  };
  const cafes = filterCafes(all, filters);
  // Google の続きのページの目印(gp)は長いため、ほかの条件のように60文字で切らない
  const google = readGoogleParams((key) => {
    const v = params[key];
    return key === "gp" ? (Array.isArray(v) ? v[0] : v) : first(v);
  });
  const active = [
    q ? `「${q}」` : null, filters.city ?? filters.prefecture ?? null, filters.type ? shopTypeLabel(filters.type) : null,
    filters.roast ? roastLabel(filters.roast) : null,
    filters.brew ? brewLabel(filters.brew) : null,
    filters.service ? serviceLabel(filters.service) : null,
    filters.origin ? `${filters.origin}の豆` : null,
  ].filter(Boolean);
  const verifiedCount = cafes.filter((c) => !c.is_sample && c.verified).length;
  const unverifiedCount = cafes.filter((c) => !c.verified).length;
  const sampleCount = cafes.filter((c) => c.is_sample).length;
  // ブラウザには一覧と地図に必要な項目だけを渡す(お店が多いため)
  const explorerCafes: ExplorerCafe[] = cafes.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    prefecture: c.prefecture,
    city: c.city,
    shop_types: c.shop_types,
    description: c.description,
    is_sample: c.is_sample,
    verified: c.verified,
    roast_levels: c.roast_levels,
    brew_methods: c.brew_methods,
    services: c.services,
    latitude: c.latitude,
    longitude: c.longitude,
  }));
  const fmt = (n: number) => n.toLocaleString("ja-JP");

  const areaHref = (prefecture?: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (prefecture) sp.set("prefecture", prefecture);
    if (filters.type) sp.set("type", filters.type);
    if (filters.verifiedOnly) sp.set("verified", "1");
    if (filters.roast) sp.set("roast", filters.roast);
    if (filters.brew) sp.set("brew", filters.brew);
    if (filters.service) sp.set("service", filters.service);
    if (filters.origin) sp.set("origin", filters.origin);
    const s = sp.toString();
    return s ? `/cafes?${s}` : "/cafes";
  };

  return (
    <div className="flex flex-col gap-12">
      <WebSearchPanel
        key={`${filters.city ?? filters.prefecture ?? ""}|${q ?? ""}`}
        defaultArea={filters.city ?? filters.prefecture ?? ""}
        defaultKeyword={q ?? ""}
        googleReady={isGooglePlacesConfigured()}
      />

      {google ? <GoogleResults params={google} cafes={all} signedIn={Boolean(user)} /> : null}

      {!google && active.length === 0 && !filters.verifiedOnly ? <RecommendedCafes cafes={all} favoriteIds={favoriteIds} /> : null}

      <section aria-labelledby="listed-cafes" className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h2 id="listed-cafes" className="heading-serif text-xl text-coffee">
            確かめて載せているお店
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            公式サイトなどで店名と住所を確かめたお店です。お気に入りに入れたり、地図で場所を見たりできます。
          </p>
        </div>
        <Form action="/cafes" role="search" className="flex max-w-3xl flex-col gap-3">
          <div className="flex gap-2">
            <label htmlFor="q" className="sr-only">
              店名・キーワード
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={60}
              placeholder="店名や地名で探す(例:焙煎、大垣、スタンド)"
              className="min-w-0 flex-1 rounded-md border border-line bg-paper px-5 py-3 text-[0.95rem] placeholder:text-ink-muted/60 focus:border-coffee focus:outline-none"
            />
            <button type="submit" className="shrink-0 rounded-md bg-coffee px-6 text-sm tracking-[0.12em] text-ivory transition-colors hover:bg-coffee-deep">
              探す
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="prefecture" className="sr-only">
                県
              </label>
              <select id="prefecture" name="prefecture" defaultValue={filters.prefecture ?? ""} className={SELECT}>
                <option value="">すべての県</option>
                {PREFECTURES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="city" className="sr-only">
                市区町村
              </label>
              <select id="city" name="city" defaultValue={filters.city ?? ""} className={SELECT}>
                <option value="">すべての市区町村</option>
                {PREFECTURES.filter((p) => cities[p].length > 0).map((p) => (
                  <optgroup key={p} label={p}>
                    {cities[p].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="type" className="sr-only">
                お店の種類
              </label>
              <select id="type" name="type" defaultValue={filters.type ?? ""} className={SELECT}>
                <option value="">すべての種類</option>
                {SHOP_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <fieldset className="flex flex-col gap-3 rounded-card border border-line bg-paper/60 p-4">
            <legend className="px-1 text-sm text-coffee">珈琲で絞る</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <FilterSelect id="roast" label="焙煎度" all="焙煎度を問わない" value={filters.roast} options={ROAST_LEVELS} />
              <FilterSelect id="brew" label="淹れ方" all="淹れ方を問わない" value={filters.brew} options={BREW_METHODS} />
              <FilterSelect id="service" label="サービス" all="サービスを問わない" value={filters.service} options={SERVICES} />
              {origins.length > 0 ? (
                <FilterSelect id="origin" label="豆の産地" all="産地を問わない" value={filters.origin} options={origins.map((o) => ({ value: o, label: o }))} />
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-xl text-xs leading-relaxed text-ink-muted">
                お店の公式サイトなどに書かれていることをもとにしています。書かれていないお店は、この条件では表示されません。
              </p>
              <button type="submit" className="rounded-full border border-coffee/30 px-5 py-2 text-xs tracking-[0.1em] text-coffee transition-colors hover:border-coffee">
                この条件で探す
              </button>
            </div>
          </fieldset>
          <label className="flex items-center gap-2 self-start text-sm text-ink-muted">
            <input type="checkbox" name="verified" value="1" defaultChecked={filters.verifiedOnly} className="accent-coffee" />
            確認済みのお店だけを表示する
          </label>
        </Form>

        <nav aria-label="エリア" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2 whitespace-nowrap md:flex-wrap">
            <li>
              <AreaChip href={areaHref()} active={!filters.prefecture} label="4県すべて" />
            </li>
            {PREFECTURES.map((p) => (
              <li key={p}>
                <AreaChip href={areaHref(p)} active={filters.prefecture === p && !filters.city} label={p} />
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
          <p className="text-sm text-ink-muted" aria-live="polite">
            {active.length > 0 ? `${active.join(" ・ ")} のお店 ` : "すべてのお店 "}
            <span className="text-coffee">{fmt(cafes.length)}件</span>
            {cafes.length > 0 ? (
              <span className="ml-2 text-xs">
                (確認済み {fmt(verifiedCount)}件{unverifiedCount > 0 ? `・未確認 ${fmt(unverifiedCount)}件` : ""}
                {sampleCount > 0 ? `・サンプル ${fmt(sampleCount)}件` : ""})
              </span>
            ) : null}
          </p>
          {active.length > 0 ? (
            <Link href="/cafes" className="text-xs text-coffee underline underline-offset-4">
              条件をクリア
            </Link>
          ) : null}
        </div>

        {all.length === 0 ? (
          <EmptyState title="掲載しているお店はまだありません">お店の情報は、取得元を確かめながら少しずつ追加していきます。</EmptyState>
        ) : cafes.length === 0 ? (
          <EmptyState
            title="条件に合うお店が見つかりませんでした"
            action={
              <Link href="/cafes" className="text-sm text-coffee underline underline-offset-4">
                すべてのお店を見る
              </Link>
            }
          >
            別のことばで探すか、エリアや種類、珈琲の条件を減らしてお試しください。上の「ウェブと SNS で探す」からも探せます。
          </EmptyState>
        ) : (
          <CafeExplorer
            key={JSON.stringify(filters)}
            cafes={explorerCafes}
            favoriteIds={favoriteIds ? [...favoriteIds] : []}
            signedIn={Boolean(user)}
          />
        )}
      </section>
    </div>
  );
}

function FilterSelect({
  id,
  label,
  all,
  value,
  options,
}: {
  id: string;
  label: string;
  all: string;
  value: string | undefined;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs tracking-[0.08em] text-ink-muted">
        {label}
      </label>
      <select id={id} name={id} defaultValue={value ?? ""} className={SELECT}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function AreaChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-block rounded-full border px-4 py-1.5 text-xs tracking-[0.08em] transition-colors duration-300 ${
        active ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper text-ink-muted hover:border-beige-deep hover:text-coffee"
      }`}
    >
      {label}
    </Link>
  );
}

function SourcePolicy() {
  return (
    <aside aria-labelledby="source-policy" className="flex max-w-3xl flex-col gap-3 rounded-card border border-line bg-cream/60 p-6 text-sm leading-loose text-ink-muted">
      <h2 id="source-policy" className="heading-serif text-base text-coffee">
        掲載情報について
      </h2>
      <p>
        載せているお店は、各店の公式サイト、市や観光協会のページ、または公式 SNS で、店名と住所を確かめたものです。各お店のページに、取得元と確認した日を記しています。
      </p>
      <p>
        営業時間や定休日は変わることがあるため掲載していません。お出かけの前に、公式サイトや公式 SNS で最新の情報をご確認ください。
      </p>
      <p>
        「ウェブと SNS で探す」は、Google・Instagram などの検索ページを開くだけの機能です。開いた先の情報は、COFFEE ROADS では確かめていません。
      </p>
      <p>
        焙煎度・豆の産地・淹れ方・サービスは、お店の公式サイトなどに書かれていたものです。豆の産地は季節で入れ替わります。
      </p>
      <p>地図は OpenStreetMap を使っています。ピンの位置は目安です。</p>
    </aside>
  );
}
