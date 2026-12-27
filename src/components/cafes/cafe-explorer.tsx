"use client";

import { useMemo, useState } from "react";
import { type CardCafe, CafeCard } from "./cafe-card";
import { CafeMap, type MapCafe } from "./cafe-map";

/** ブラウザに渡す項目(一覧のカードと地図に必要なものだけ) */
export type ExplorerCafe = CardCafe & { latitude: number | null; longitude: number | null };

type Props = {
  cafes: ExplorerCafe[];
  favoriteIds: string[];
  signedIn: boolean;
};

/** 一覧は一度に出しすぎないよう、この数ずつ表示する */
const STEP = 30;

/** 店舗の一覧と地図。スマホでは「一覧/地図」を切り替え、広い画面では並べて表示する */
export function CafeExplorer({ cafes, favoriteIds, signedIn }: Props) {
  const [view, setView] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visible, setVisible] = useState(STEP);
  const favorites = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const mapCafes = useMemo<MapCafe[]>(
    () =>
      cafes.flatMap((c) =>
        c.latitude !== null && c.longitude !== null
          ? [{ id: c.id, slug: c.slug, name: c.name, latitude: c.latitude, longitude: c.longitude, isSample: c.is_sample, verified: c.verified }]
          : [],
      ),
    [cafes],
  );
  const located = useMemo(() => new Set(mapCafes.map((c) => c.id)), [mapCafes]);
  const hasUnverified = cafes.some((c) => !c.verified);
  const hasSample = cafes.some((c) => c.is_sample);

  // 地図で選んだお店が、まだ表示していない位置にあれば一覧をそこまで広げる
  const selectedIndex = selectedId ? cafes.findIndex((c) => c.id === selectedId) : -1;
  const shown = Math.max(visible, selectedIndex + 1);

  const showOnMap = (id: string) => {
    setSelectedId(id);
    setView("map");
  };

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="表示の切り替え" className="flex gap-1 self-start rounded-full border border-line p-1 text-sm lg:hidden">
        {(["list", "map"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`rounded-full px-5 py-1.5 tracking-[0.08em] transition-colors ${view === v ? "bg-coffee text-ivory" : "text-ink-muted"}`}
          >
            {v === "list" ? "一覧" : "地図"}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <div className={`flex flex-col gap-5 ${view === "list" ? "" : "hidden lg:flex"}`}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {cafes.slice(0, shown).map((c) => (
              <li key={c.id}>
                <CafeCard
                  cafe={c}
                  favorite={favorites.has(c.id)}
                  signedIn={signedIn}
                  selected={c.id === selectedId}
                  mapButton={
                    located.has(c.id) ? (
                      <button type="button" onClick={() => showOnMap(c.id)} className="text-ink-muted underline-offset-4 hover:text-coffee hover:underline">
                        地図で見る
                      </button>
                    ) : (
                      <span className="text-ink-muted">地図の位置は未登録です</span>
                    )
                  }
                />
              </li>
            ))}
          </ul>
          {shown < cafes.length ? (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setVisible(shown + STEP)}
                className="rounded-full border border-coffee px-6 py-2 text-sm text-coffee transition-colors hover:bg-cream"
              >
                もっと見る
              </button>
              <p className="text-xs text-ink-muted">
                {shown}件を表示中(全{cafes.length}件)
              </p>
            </div>
          ) : null}
        </div>
        <div className={`lg:sticky lg:top-32 ${view === "map" ? "" : "hidden lg:block"}`}>
          <CafeMap
            cafes={mapCafes}
            selectedId={selectedId}
            onSelect={setSelectedId}
            label="お店の地図"
            className="h-[70vh] min-h-[22rem] lg:h-[calc(100vh-11rem)] lg:max-h-[48rem]"
          />
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            テラコッタ色のピンは確認済みのお店です。
            {hasUnverified ? "小さな茶色の点は未確認のお店(OpenStreetMap の登録)です。" : ""}
            {hasSample ? "ベージュのピンはサンプル(架空の店舗)です。" : ""}
            位置は目安です。
          </p>
        </div>
      </div>
    </div>
  );
}
