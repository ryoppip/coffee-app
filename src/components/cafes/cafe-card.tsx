import Link from "next/link";
import type { Cafe } from "@/lib/cafes/cafes";
import { BREW_METHODS, ROAST_LEVELS, SERVICES, brewLabel, inOrder, roastLabel, serviceLabel, shopTypeLabel } from "@/lib/cafes/labels";
import { CafeFavoriteToggle } from "./favorite-toggle";

export function SampleBadge() {
  return (
    <span className="inline-block rounded-full border border-beige-deep bg-beige/60 px-2.5 py-0.5 text-[0.7rem] tracking-[0.08em] text-ink-muted">
      サンプル(架空の店舗)
    </span>
  );
}

/** OpenStreetMap の登録をもとに載せている、まだ確かめていないお店の印 */
export function UnverifiedBadge() {
  return (
    <span className="inline-block rounded-full border border-line bg-ivory px-2.5 py-0.5 text-[0.7rem] tracking-[0.08em] text-ink-muted">
      未確認(OpenStreetMap)
    </span>
  );
}

/** 一覧のカードに必要な項目 */
export type CardCafe = Pick<
  Cafe,
  "id" | "slug" | "name" | "prefecture" | "city" | "shop_types" | "description" | "is_sample" | "verified" | "roast_levels" | "brew_methods" | "services"
>;

/** 焙煎度・淹れ方・サービスを1行にまとめた短い案内(取得元に書かれているものだけ) */
export function CoffeeDetailLine({ cafe }: { cafe: Pick<Cafe, "roast_levels" | "brew_methods" | "services"> }) {
  const roast = inOrder(ROAST_LEVELS, cafe.roast_levels).map(roastLabel);
  const items = [
    roast.length > 0 ? roast.join("・") : null,
    ...inOrder(BREW_METHODS, cafe.brew_methods).map(brewLabel),
    ...inOrder(SERVICES, cafe.services).map(serviceLabel),
  ].filter((v): v is string => v !== null);
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="珈琲の情報">
      {items.slice(0, 5).map((item, i) => (
        <li key={item} className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] tracking-[0.04em] ${i === 0 && roast.length > 0 ? "border-terracotta/40 text-terracotta" : "border-line text-ink-muted"}`}>
          {item}
        </li>
      ))}
      {items.length > 5 ? <li className="px-1 py-0.5 text-[0.7rem] text-ink-muted">ほか{items.length - 5}件</li> : null}
    </ul>
  );
}

export function ShopTypeChips({ types }: { types: readonly string[] }) {
  if (types.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="お店の種類">
      {types.map((t) => (
        <li key={t} className="rounded-full bg-cream px-2.5 py-0.5 text-[0.7rem] tracking-[0.06em] text-olive">
          {shopTypeLabel(t)}
        </li>
      ))}
    </ul>
  );
}

type CafeCardProps = {
  cafe: CardCafe;
  favorite: boolean;
  signedIn: boolean;
  selected?: boolean;
  /** 地図のピンを表示するボタン(一覧と地図を並べる画面で使う) */
  mapButton?: React.ReactNode;
};

export function CafeCard({ cafe, favorite, signedIn, selected = false, mapButton }: CafeCardProps) {
  return (
    <article
      className={`flex h-full flex-col gap-3 rounded-card border bg-paper p-5 transition-colors duration-300 ${
        selected ? "border-coffee" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-xs tracking-[0.08em] text-ink-muted">
            {cafe.prefecture} {cafe.city}
          </p>
          <h3 className="heading-serif text-lg leading-snug text-coffee">
            <Link href={`/cafes/${cafe.slug}`} className="underline-offset-4 hover:underline">
              {cafe.name}
            </Link>
          </h3>
        </div>
        <CafeFavoriteToggle cafeId={cafe.id} cafeName={cafe.name} initial={favorite} signedIn={signedIn} compact />
      </div>
      {cafe.is_sample ? (
        <div>
          <SampleBadge />
        </div>
      ) : !cafe.verified ? (
        <div>
          <UnverifiedBadge />
        </div>
      ) : null}
      <ShopTypeChips types={cafe.shop_types} />
      <CoffeeDetailLine cafe={cafe} />
      {cafe.description ? <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">{cafe.description}</p> : null}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs">
        <Link href={`/cafes/${cafe.slug}`} className="text-coffee underline underline-offset-4">
          詳しく見る
        </Link>
        {mapButton}
      </div>
    </article>
  );
}
