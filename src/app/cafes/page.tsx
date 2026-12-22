import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { CafeExplorer } from "@/components/cafes/cafe-explorer";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentUser } from "@/lib/auth/dal";
import { type CafeFilters, citiesByPrefecture, filterCafes, getFavoriteCafeIds, getPublishedCafes } from "@/lib/cafes/cafes";
import { PREFECTURES, SHOP_TYPES, isPrefecture, isShopType, shopTypeLabel } from "@/lib/cafes/labels";

export const metadata: Metadata = {
  title: "カフェ・ロースター",
  description: "愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店、自家焙煎店、コーヒースタンド、ロースターを探す。",
};

export default function CafesPage({ searchParams }: PageProps<"/cafes">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <SectionHeading
        as="h1"
        eyebrow="Cafés & Roasters"
        title="一杯に、会いにいく"
        description="愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店や自家焙煎店、コーヒースタンド、ロースターを探せます。"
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

  const q = first(params.q);
  const prefParam = first(params.prefecture);
  const cityParam = first(params.city);
  const typeParam = first(params.type);
  // 市区町村はその県と食い違わないときだけ使う(県を変えて探し直したときは県を優先する)
  const cityOf = cityParam ? PREFECTURES.find((p) => cities[p].includes(cityParam)) : undefined;
  const cityPref = cityOf && (!isPrefecture(prefParam) || prefParam === cityOf) ? cityOf : undefined;
  const filters: CafeFilters = {
    q,
    prefecture: cityPref ?? (isPrefecture(prefParam) ? prefParam : undefined),
    city: cityPref ? cityParam : undefined,
    type: isShopType(typeParam) ? typeParam : undefined,
  };
  const cafes = filterCafes(all, filters);
  const active = [q ? `「${q}」` : null, filters.city ?? filters.prefecture ?? null, filters.type ? shopTypeLabel(filters.type) : null].filter(Boolean);
  const realCount = cafes.filter((c) => !c.is_sample).length;

  const areaHref = (prefecture?: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (prefecture) sp.set("prefecture", prefecture);
    if (filters.type) sp.set("type", filters.type);
    const s = sp.toString();
    return s ? `/cafes?${s}` : "/cafes";
  };

  return (
    <div className="flex flex-col gap-8">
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
            className="min-w-0 flex-1 rounded-full border border-line bg-paper px-5 py-3 text-[0.95rem] placeholder:text-ink-muted/60 focus:border-coffee focus:outline-none"
          />
          <button type="submit" className="shrink-0 rounded-full bg-coffee px-6 text-sm tracking-[0.14em] text-ivory transition-colors hover:bg-coffee-deep">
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
          <span className="text-coffee">{cafes.length}件</span>
          {cafes.length > 0 ? <span className="ml-2 text-xs">(実在 {realCount}件・サンプル {cafes.length - realCount}件)</span> : null}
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
          別のことばで探すか、エリアや種類の条件を減らしてお試しください。
        </EmptyState>
      ) : (
        <CafeExplorer cafes={cafes} favoriteIds={favoriteIds ? [...favoriteIds] : []} signedIn={Boolean(user)} />
      )}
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
        実在のお店は、各店の公式サイト、または県の観光連盟が公開している記事で、店名と住所を確かめたものだけを掲載しています。各お店のページに、取得元と確認した日を記しています。
      </p>
      <p>
        営業時間や定休日は変わることがあるため掲載していません。お出かけの前に、公式サイトや公式 SNS で最新の情報をご確認ください。「サンプル」と表示しているお店は、画面を確かめるための架空の店舗です。
      </p>
      <p>地図は OpenStreetMap を使っています。ピンの位置は住所から求めた目安です。</p>
    </aside>
  );
}
