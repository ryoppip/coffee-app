/**
 * ヒーローの図版:「コーヒーベルト」の海図。
 * 正距円筒図法(x = 経度、y = −緯度)で、北緯25度〜南緯25度の帯と、主な産地から東海地方への道のりを描く。
 * 大陸の輪郭は描かず、経緯線と位置だけで地図帳の一枚に見せる。
 */

type Place = { name: string; label: string; lon: number; lat: number };

// 位置は各国の代表的な産地のおおよその緯度・経度
const ORIGINS: Place[] = [
  { name: "COLOMBIA", label: "4°N", lon: -75, lat: 4 },
  { name: "BRAZIL", label: "19°S", lon: -46, lat: -19 },
  { name: "ETHIOPIA", label: "7°N", lon: 38, lat: 7 },
  { name: "INDONESIA", label: "4°N", lon: 98, lat: 4 },
];
const CUP: Place = { name: "YOUR CUP", label: "35°N", lon: 137, lat: 35 };

const X0 = -88;
const X1 = 152;
const Y0 = -46; // 北緯46度
const Y1 = 30; // 南緯30度

const pt = (p: Place) => ({ x: p.lon, y: -p.lat });

function route(from: Place, i: number): string {
  const a = pt(from);
  const b = pt(CUP);
  // 北へふくらむ弧(産地ごとに少しずつ高さを変える)
  const cx = (a.x + b.x) / 2 - 6;
  const cy = Math.min(a.y, b.y) - 6 - i * 3;
  return `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`;
}

export function HeroVisual() {
  const lons = [-90, -60, -30, 0, 30, 60, 90, 120, 150];
  const lats = [45, 30, 15, 0, -15, -30];

  return (
    <figure className="relative flex flex-col overflow-hidden rounded-card border border-coffee/20 bg-paper shadow-[0_1px_0_rgba(58,37,25,0.06),0_24px_48px_-32px_rgba(58,37,25,0.35)]">
      {/* 図版の見出し */}
      <div className="flex items-center justify-between border-b border-coffee/15 px-5 py-3 font-mono text-[0.62rem] tracking-[0.2em] text-ink-muted uppercase">
        <span>Plate 01 — The Coffee Belt</span>
        <span aria-hidden="true">Equirectangular</span>
      </div>

      <div className="bg-grid relative px-3 pt-4 pb-2">
        <svg
          viewBox={`${X0} ${Y0} ${X1 - X0} ${Y1 - Y0}`}
          role="img"
          aria-label="コーヒーベルト(北緯25度から南緯25度の帯)と、コロンビア・ブラジル・エチオピア・インドネシアから東海地方の一杯へ向かう道のりの図"
          className="h-auto w-full overflow-visible"
        >
          {/* コーヒーベルト */}
          <rect x={X0} y={-25} width={X1 - X0} height={50} fill="#f2ddd1" opacity="0.75" />
          <line x1={X0} x2={X1} y1={-25} y2={-25} stroke="#b4532e" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
          <line x1={X0} x2={X1} y1={25} y2={25} stroke="#b4532e" strokeWidth="0.35" strokeDasharray="1.5 1.5" />

          {/* 経緯線 */}
          {lons.map((x) => (
            <line key={`lon${x}`} x1={x} x2={x} y1={Y0} y2={Y1} stroke="#3a2519" strokeOpacity="0.12" strokeWidth="0.25" />
          ))}
          {lats.map((lat) => (
            <line
              key={`lat${lat}`}
              x1={X0}
              x2={X1}
              y1={-lat}
              y2={-lat}
              stroke="#3a2519"
              strokeOpacity={lat === 0 ? 0.35 : 0.12}
              strokeWidth={lat === 0 ? 0.4 : 0.25}
            />
          ))}

          {/* 緯度の注記 */}
          <g fontFamily="var(--font-plex-mono), monospace" fontSize="3.4" fill="#6b5a4d" letterSpacing="0.3">
            <text x={X0 + 2} y={-26.5}>
              25°N
            </text>
            <text x={X1 - 2} y={-1.2} textAnchor="end">
              EQUATOR
            </text>
            <text x={X0 + 2} y={28.8}>
              25°S
            </text>
            <text x={X1 - 2} y={-17} textAnchor="end" fill="#b4532e" letterSpacing="0.6">
              COFFEE BELT
            </text>
          </g>

          {/* 道のり */}
          {ORIGINS.map((o, i) => (
            <path
              key={o.name}
              d={route(o, i)}
              pathLength={1}
              fill="none"
              stroke={i === 2 ? "#b4532e" : "#3a2519"}
              strokeOpacity={i === 2 ? 0.9 : 0.55}
              strokeWidth="0.6"
              strokeLinecap="round"
              className="animate-draw"
              style={{ animationDelay: `${0.5 + i * 0.25}s` }}
            />
          ))}

          {/* 産地 */}
          {ORIGINS.map((o) => {
            const p = pt(o);
            const below = o.lat < 0;
            return (
              <g key={o.name}>
                <circle cx={p.x} cy={p.y} r="2.3" fill="#fbf8f1" stroke="#3a2519" strokeWidth="0.7" />
                <circle cx={p.x} cy={p.y} r="0.9" fill="#3a2519" />
                <text
                  x={p.x}
                  y={below ? p.y + 7.5 : p.y + 7}
                  textAnchor="middle"
                  fontFamily="var(--font-barlow-condensed), sans-serif"
                  fontWeight="600"
                  fontSize="5.2"
                  letterSpacing="0.4"
                  fill="#3a2519"
                >
                  {o.name}
                </text>
              </g>
            );
          })}

          {/* 一杯(現在地) */}
          <g>
            <circle
              cx={pt(CUP).x}
              cy={pt(CUP).y}
              r="2.4"
              fill="#b4532e"
              className="animate-ping-slow"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
            <circle cx={pt(CUP).x} cy={pt(CUP).y} r="2.4" fill="#b4532e" stroke="#fbf8f1" strokeWidth="0.8" />
            <text
              x={pt(CUP).x}
              y={pt(CUP).y - 5.5}
              textAnchor="middle"
              fontFamily="var(--font-barlow-condensed), sans-serif"
              fontWeight="700"
              fontSize="5.8"
              letterSpacing="0.3"
              fill="#b4532e"
            >
              {CUP.name}
            </text>
          </g>
        </svg>
      </div>

      {/* 凡例:道のりの一覧 */}
      <figcaption className="grid grid-cols-2 border-t border-coffee/15 font-mono text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase sm:grid-cols-4">
        {ORIGINS.map((o, i) => (
          <span key={o.name} className={`flex flex-col gap-0.5 px-4 py-3 ${i > 0 ? "sm:border-l" : ""} ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t sm:border-t-0" : ""} border-coffee/10`}>
            <span className={i === 2 ? "text-terracotta" : "text-coffee"}>{String(i + 1).padStart(2, "0")} {o.name}</span>
            <span>{o.label}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
