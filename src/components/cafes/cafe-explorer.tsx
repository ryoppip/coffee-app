"use client";

import { useMemo, useState } from "react";
import type { Cafe } from "@/lib/cafes/cafes";
import { CafeCard } from "./cafe-card";
import { CafeMap, type MapCafe } from "./cafe-map";

type Props = {
  cafes: Cafe[];
  favoriteIds: string[];
  signedIn: boolean;
};

/** 店舗の一覧と地図。スマホでは「一覧/地図」を切り替え、広い画面では並べて表示する */
export function CafeExplorer({ cafes, favoriteIds, signedIn }: Props) {
  const [view, setView] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const favorites = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const mapCafes = useMemo<MapCafe[]>(
    () =>
      cafes.flatMap((c) =>
        c.latitude !== null && c.longitude !== null
          ? [{ id: c.id, slug: c.slug, name: c.name, latitude: c.latitude, longitude: c.longitude, isSample: c.is_sample }]
          : [],
      ),
    [cafes],
  );
  const located = useMemo(() => new Set(mapCafes.map((c) => c.id)), [mapCafes]);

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
        <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 ${view === "list" ? "" : "hidden lg:grid"}`}>
          {cafes.map((c) => (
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
        <div className={`lg:sticky lg:top-32 ${view === "map" ? "" : "hidden lg:block"}`}>
          <CafeMap
            cafes={mapCafes}
            selectedId={selectedId}
            onSelect={setSelectedId}
            label="お店の地図"
            className="h-[70vh] min-h-[22rem] lg:h-[calc(100vh-11rem)] lg:max-h-[48rem]"
          />
          <p className="mt-2 text-xs text-ink-muted">
            テラコッタ色のピンは実在のお店、ベージュのピンはサンプル(架空の店舗)です。位置は住所から求めた目安です。
          </p>
        </div>
      </div>
    </div>
  );
}
