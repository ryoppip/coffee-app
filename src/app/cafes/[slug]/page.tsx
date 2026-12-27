import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SampleBadge, ShopTypeChips, UnverifiedBadge } from "@/components/cafes/cafe-card";
import { CafeMap } from "@/components/cafes/cafe-map";
import { CafeFavoriteToggle } from "@/components/cafes/favorite-toggle";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentUser } from "@/lib/auth/dal";
import { type Cafe, getCafeBySlug, getFavoriteCafeIds } from "@/lib/cafes/cafes";
import {
  BREW_METHODS,
  ROAST_LEVELS,
  SERVICES,
  brewLabel,
  directionsUrl,
  formatCheckedOn,
  inOrder,
  roastLabel,
  serviceLabel,
} from "@/lib/cafes/labels";
import { shopSearchServices } from "@/lib/cafes/web-search";

export async function generateMetadata({ params }: PageProps<"/cafes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cafe = await getCafeBySlug(slug);
  if (!cafe) return { title: "お店が見つかりません" };
  return {
    title: cafe.name,
    description: cafe.description || `${cafe.prefecture}${cafe.city}のコーヒー店`,
    robots: cafe.is_sample ? { index: false } : undefined,
  };
}

export default function CafePage({ params }: PageProps<"/cafes/[slug]">) {
  return (
    <Suspense fallback={<LoadingState label="お店の情報を読み込んでいます" />}>
      <CafeContent params={params} />
    </Suspense>
  );
}

async function CafeContent({ params }: Pick<PageProps<"/cafes/[slug]">, "params">) {
  const { slug } = await params;
  const [cafe, user, favorites] = await Promise.all([getCafeBySlug(slug), getCurrentUser(), getFavoriteCafeIds()]);
  if (!cafe) notFound();
  const location = cafe.latitude !== null && cafe.longitude !== null ? { latitude: cafe.latitude, longitude: cafe.longitude } : null;

  return (
    <article className="py-14 md:py-20">
      <Container className="flex flex-col gap-10">
        <nav aria-label="パンくずリスト" className="text-xs tracking-[0.1em] text-ink-muted">
          <Link href="/cafes" className="hover:text-coffee">
            カフェ・ロースター
          </Link>
          <span className="mx-2">/</span>
          <Link href={`/cafes?prefecture=${encodeURIComponent(cafe.prefecture)}`} className="hover:text-coffee">
            {cafe.prefecture}
          </Link>
          <span className="mx-2">/</span>
          <span>{cafe.name}</span>
        </nav>

        {cafe.is_sample ? (
          <p role="note" className="rounded-card border border-beige-deep bg-beige/40 px-5 py-4 text-sm leading-relaxed text-ink">
            このお店は、画面を確かめるための<strong className="font-medium">架空のサンプル</strong>です。実在するお店ではありません。
          </p>
        ) : !cafe.verified ? (
          <p role="note" className="rounded-card border border-line bg-cream px-5 py-4 text-sm leading-relaxed text-ink">
            このお店は、OpenStreetMap の登録をもとに載せています。COFFEE ROADS では
            <strong className="font-medium">まだ営業しているか・住所が正しいかを確かめていません</strong>
            。お出かけの前に、お店の公式サイトや SNS、地図アプリなどでご確認ください。
          </p>
        ) : null}

        <header className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs tracking-[0.12em] text-ink-muted">
              {cafe.prefecture} {cafe.city}
            </p>
            {cafe.is_sample ? <SampleBadge /> : !cafe.verified ? <UnverifiedBadge /> : null}
          </div>
          <h1 className="heading-serif text-3xl leading-snug text-coffee md:text-4xl">{cafe.name}</h1>
          <ShopTypeChips types={cafe.shop_types} />
          {cafe.description ? <p className="max-w-2xl leading-loose text-ink">{cafe.description}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <CafeFavoriteToggle cafeId={cafe.id} cafeName={cafe.name} initial={favorites?.has(cafe.id) ?? false} signedIn={Boolean(user)} />
            {cafe.is_sample ? null : (
              <a href={directionsUrl(cafe)} target="_blank" rel="noreferrer" className={buttonClass("primary", "md")}>
                経路を調べる(Google マップ)
              </a>
            )}
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <Details cafe={cafe} />
          <div className="flex flex-col gap-2">
            {location ? (
              <>
                <CafeMap
                  cafes={[{ id: cafe.id, slug: cafe.slug, name: cafe.name, ...location, isSample: cafe.is_sample, verified: true }]}
                  linkToDetail={false}
                  label={`${cafe.name}の地図`}
                  className="h-80 md:h-96"
                />
                <p className="text-xs text-ink-muted">
                  {cafe.is_sample
                    ? "サンプルのため、市区町村の中心付近を表示しています。"
                    : cafe.verified
                      ? "ピンの位置は住所から求めた目安です。"
                      : "ピンの位置は OpenStreetMap に登録された位置です。"}
                </p>
              </>
            ) : (
              <p className="rounded-card border border-line bg-cream px-5 py-8 text-center text-sm text-ink-muted">地図の位置はまだ登録されていません。</p>
            )}
          </div>
        </div>

        <Source cafe={cafe} />

        <Link href="/cafes" className="self-start text-sm text-coffee underline underline-offset-4">
          ← お店の一覧へ
        </Link>
      </Container>
    </article>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-xs tracking-[0.1em] text-ink-muted">{label}</dt>
      <dd className="text-sm leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function DetailChips({ items }: { items: { key: string; label: string; href: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            className="inline-block rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-muted transition-colors hover:border-coffee hover:text-coffee"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 焙煎度・淹れ方・サービス・豆の産地。押すと同じ条件のお店を探せる */
function CoffeeRows({ cafe }: { cafe: Cafe }) {
  const search = (key: string, value: string) => `/cafes?${new URLSearchParams({ [key]: value })}`;
  const roast = inOrder(ROAST_LEVELS, cafe.roast_levels);
  const brew = inOrder(BREW_METHODS, cafe.brew_methods);
  const services = inOrder(SERVICES, cafe.services);
  if (roast.length + brew.length + services.length + cafe.origins.length === 0) {
    return (
      <Row label="珈琲の情報">
        <span className="text-ink-muted">焙煎度や豆の産地は、取得元で確かめられたものがまだないため載せていません。</span>
      </Row>
    );
  }
  return (
    <>
      {roast.length > 0 ? (
        <Row label="焙煎度">
          <DetailChips items={roast.map((v) => ({ key: v, label: roastLabel(v), href: search("roast", v) }))} />
        </Row>
      ) : null}
      {brew.length > 0 ? (
        <Row label="淹れ方">
          <DetailChips items={brew.map((v) => ({ key: v, label: brewLabel(v), href: search("brew", v) }))} />
        </Row>
      ) : null}
      {services.length > 0 ? (
        <Row label="サービス">
          <DetailChips items={services.map((v) => ({ key: v, label: serviceLabel(v), href: search("service", v) }))} />
        </Row>
      ) : null}
      {cafe.origins.length > 0 ? (
        <Row label="豆の産地">
          <span className="flex flex-col gap-2">
            <DetailChips items={cafe.origins.map((o) => ({ key: o, label: o, href: search("origin", o) }))} />
            <span className="text-xs text-ink-muted">確かめた時点で扱っていた豆の産地です。季節によって入れ替わります。</span>
          </span>
        </Row>
      ) : null}
    </>
  );
}

const EXTERNAL = "break-all text-coffee underline underline-offset-4";

function Details({ cafe }: { cafe: Cafe }) {
  const noHours = !cafe.business_hours && !cafe.regular_holiday;
  return (
    <dl className="border-t border-line">
      <Row label="住所">{cafe.address || "未登録"}</Row>
      <Row label="営業時間・定休日">
        {noHours ? (
          <span>
            変わることがあるため掲載していません。
            {cafe.website_url || cafe.instagram_url ? "公式サイト・公式 SNS でご確認ください。" : "お出かけ前にお店の最新情報をご確認ください。"}
          </span>
        ) : (
          <span className="flex flex-col gap-1">
            {cafe.business_hours ? <span>営業時間:{cafe.business_hours}</span> : null}
            {cafe.regular_holiday ? <span>定休日:{cafe.regular_holiday}</span> : null}
          </span>
        )}
      </Row>
      <CoffeeRows cafe={cafe} />
      {cafe.features.length > 0 ? (
        <Row label="特徴">
          <ul className="flex flex-wrap gap-1.5">
            {cafe.features.map((f) => (
              <li key={f} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-muted">
                {f}
              </li>
            ))}
          </ul>
        </Row>
      ) : null}
      <Row label="公式サイト">
        {cafe.website_url ? (
          <a href={cafe.website_url} target="_blank" rel="noreferrer" className={EXTERNAL}>
            {cafe.website_url}
          </a>
        ) : (
          "登録されていません"
        )}
      </Row>
      {cafe.instagram_url ? (
        <Row label="Instagram">
          <a href={cafe.instagram_url} target="_blank" rel="noreferrer" className={EXTERNAL}>
            {cafe.instagram_url.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "")}
          </a>
        </Row>
      ) : null}
      <Row label="ほかで調べる">
        <ul className="flex flex-wrap gap-2">
          {shopSearchServices(cafe).map((s) => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-baseline gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-xs text-coffee hover:border-coffee"
              >
                {s.label}
                <span className="text-[0.65rem] text-ink-muted">{s.note}</span>
                <span className="sr-only">(新しいタブで開きます)</span>
              </a>
            </li>
          ))}
        </ul>
      </Row>
    </dl>
  );
}

function Source({ cafe }: { cafe: Cafe }) {
  const checked = formatCheckedOn(cafe.source_checked_on);
  return (
    <aside aria-labelledby="cafe-source" className="flex max-w-3xl flex-col gap-2 rounded-card border border-line bg-cream/60 p-5 text-xs leading-relaxed text-ink-muted">
      <h2 id="cafe-source" className="text-sm tracking-[0.08em] text-coffee">
        掲載情報の取得元
      </h2>
      <p>
        {cafe.source_url ? (
          <a href={cafe.source_url} target="_blank" rel="noreferrer" className="break-all text-coffee underline underline-offset-4">
            {cafe.source_name}
          </a>
        ) : (
          cafe.source_name
        )}
        {checked ? (cafe.verified ? `(${checked}に確認)` : `(${checked}に取得)`) : null}
      </p>
      {cafe.is_sample ? null : cafe.verified ? (
        <p>確認した時点の情報です。閉店・移転などで変わっている場合があります。</p>
      ) : (
        <p>
          OpenStreetMap は、だれでも編集できる地図のデータです。データは © OpenStreetMap contributors(ODbL)。住所は位置から国土地理院のデータで求めた目安で、多くは町名までです。
        </p>
      )}
    </aside>
  );
}
