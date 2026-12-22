"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type MapCafe = {
  id: string;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  isSample: boolean;
};

type Props = {
  cafes: readonly MapCafe[];
  /** この店のピンを強調し、吹き出しを開く */
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** 吹き出しに「詳しく見る」を出す(詳細ページでは出さない) */
  linkToDetail?: boolean;
  className?: string;
  label: string;
};

// 4県全体が入る範囲(店舗がないときの表示)
const AREA_BOUNDS: [[number, number], [number, number]] = [
  [33.7, 135.8],
  [36.5, 139.2],
];

function pinHtml(isSample: boolean, selected: boolean): string {
  const size = selected ? "h-5 w-5" : "h-4 w-4";
  const color = isSample ? "bg-beige-deep" : "bg-terracotta";
  const ring = selected ? "ring-4 ring-coffee/30" : "";
  return `<span class="block ${size} ${color} ${ring} rounded-full border-2 border-ivory shadow-sm"></span>`;
}

/** OpenStreetMap の地図に店舗のピンを表示する(Leaflet はブラウザでのみ読み込む) */
export function CafeMap({ cafes, selectedId = null, onSelect, linkToDetail = true, className = "", label }: Props) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef(new Map<string, Marker>());
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onSelectRef = useRef(onSelect);
  const interactedRef = useRef(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 画面の再描画で配列が作り直されても、店舗と位置が同じなら地図は作り直さない
  const cafesKey = cafes.map((c) => `${c.id}:${c.latitude}:${c.longitude}:${c.isSample ? 1 : 0}`).join("|");
  const cafesRef = useRef(cafes);
  useEffect(() => {
    cafesRef.current = cafes;
  }, [cafes]);

  // 地図の作成とピンの配置(店舗の一覧が変わったら作り直す)
  useEffect(() => {
    let cancelled = false;
    const markers = markersRef.current;
    const cafes = cafesRef.current;

    import("leaflet")
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        leafletRef.current = L;
        const map = L.map(containerRef.current, { scrollWheelZoom: false });
        mapRef.current = map;
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>');
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
        }).addTo(map);

        for (const cafe of cafes) {
          const marker = L.marker([cafe.latitude, cafe.longitude], {
            title: cafe.name,
            alt: cafe.name,
            icon: L.divIcon({ className: "", html: pinHtml(cafe.isSample, false), iconSize: [20, 20], iconAnchor: [10, 10] }),
          }).addTo(map);

          // 吹き出しは DOM で組み立てる(店名を HTML として解釈させない)
          const popup = document.createElement("div");
          popup.className = "flex flex-col gap-1 font-sans";
          const name = document.createElement("strong");
          name.className = "text-sm text-coffee";
          name.textContent = cafe.name;
          popup.append(name);
          if (cafe.isSample) {
            const note = document.createElement("span");
            note.className = "text-xs text-ink-muted";
            note.textContent = "サンプル(架空の店舗)";
            popup.append(note);
          }
          if (linkToDetail) {
            const link = document.createElement("a");
            link.href = `/cafes/${cafe.slug}`;
            link.className = "text-xs text-coffee underline underline-offset-4";
            link.textContent = "詳しく見る";
            link.addEventListener("click", (e) => {
              e.preventDefault();
              router.push(`/cafes/${cafe.slug}`);
            });
            popup.append(link);
          }
          marker.bindPopup(popup, { closeButton: false });
          marker.on("click", () => onSelectRef.current?.(cafe.id));
          markers.set(cafe.id, marker);
        }

        // 表示サイズが変わったら描き直し、利用者がまだ地図を動かしていなければ表示範囲を合わせ直す
        // (スマホの「地図」タブのように非表示のまま作ると大きさが 0 になり、レイアウトの確定前は大きさが変わるため)
        const container = containerRef.current;
        interactedRef.current = false;
        map.on("dragstart", () => {
          interactedRef.current = true;
        });
        container.addEventListener("pointerdown", () => {
          interactedRef.current = true;
        });
        const fit = () => {
          if (cafes.length === 1) map.setView([cafes[0].latitude, cafes[0].longitude], 15);
          else if (cafes.length > 1) map.fitBounds(L.latLngBounds(cafes.map((c) => [c.latitude, c.longitude])), { padding: [32, 32], maxZoom: 14 });
          else map.fitBounds(AREA_BOUNDS);
        };
        const observer = new ResizeObserver(() => {
          map.invalidateSize();
          if (!interactedRef.current && container.clientWidth > 0 && container.clientHeight > 0) fit();
        });
        observer.observe(container);
        map.on("unload", () => observer.disconnect());
        map.setView([35.0, 137.4], 7);
        if (container.clientWidth > 0 && container.clientHeight > 0) fit();
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markers.clear();
    };
  }, [cafesKey, linkToDetail, router]);

  // 選ばれた店のピンを強調する
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || status !== "ready") return;
    for (const cafe of cafesRef.current) {
      const marker = markersRef.current.get(cafe.id);
      if (!marker) continue;
      const selected = cafe.id === selectedId;
      marker.setIcon(L.divIcon({ className: "", html: pinHtml(cafe.isSample, selected), iconSize: [20, 20], iconAnchor: [10, 10] }));
      marker.setZIndexOffset(selected ? 1000 : 0);
      if (selected) {
        interactedRef.current = true;
        map.panTo(marker.getLatLng());
        marker.openPopup();
      }
    }
  }, [cafesKey, selectedId, status]);

  return (
    <div className={`relative isolate overflow-hidden rounded-card border border-line bg-cream ${className}`}>
      <div ref={containerRef} role="region" aria-label={label} className="h-full w-full" />
      {status !== "ready" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-cream text-sm text-ink-muted">
          {status === "loading" ? "地図を読み込んでいます…" : "地図を読み込めませんでした。住所や一覧からお探しください。"}
        </div>
      ) : null}
    </div>
  );
}
