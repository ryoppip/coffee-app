/**
 * ヒーローの図版:「コーヒーベルト」の地図。
 * 正距円筒図法(x = 経度、y = −緯度)。陸地は点の並びで表し、北緯25度〜南緯25度の帯(コーヒーベルト)と、
 * 主な産地から日本(あなたの一杯)への道のりを描く。
 * 陸地の形は、地図の雰囲気を伝えるための大まかな輪郭(正確な海岸線ではない)。
 */

type Place = { name: string; lat: string; lon: number; latDeg: number };

// 位置は各国の代表的な産地のおおよその緯度・経度
const ORIGINS: Place[] = [
  { name: "コロンビア", lat: "北緯4°", lon: -75, latDeg: 4 },
  { name: "ブラジル", lat: "南緯19°", lon: -46, latDeg: -19 },
  { name: "エチオピア", lat: "北緯7°", lon: 38, latDeg: 7 },
  { name: "インドネシア", lat: "南緯2°", lon: 102, latDeg: -2 },
];
// 東海地方(名古屋のあたり)
const CUP = { lon: 137, latDeg: 35 };

const X0 = -108;
const X1 = 156;
const Y0 = -52; // 北緯52度
const Y1 = 42; // 南緯42度

type Poly = readonly (readonly [number, number])[];

/** 陸地の大まかな輪郭 [経度, 緯度] */
const LAND: readonly Poly[] = [
  // 北アメリカ(表示範囲の部分)
  [[-125, 52], [-124, 40], [-117, 32], [-112, 30], [-110, 24], [-105, 20], [-96, 16], [-92, 15], [-86, 12], [-83, 9], [-78, 8], [-80, 9], [-83, 15], [-88, 16], [-88, 21], [-91, 19], [-97, 21], [-97, 27], [-90, 29], [-84, 30], [-82, 27], [-80, 25], [-81, 31], [-76, 35], [-70, 42], [-66, 45], [-60, 47], [-56, 52]],
  // キューバ
  [[-85, 22], [-80, 23], [-74, 20], [-78, 21]],
  // 南アメリカ
  [[-78, 8], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -5], [-35, -9], [-39, -14], [-40, -22], [-48, -26], [-53, -34], [-58, -38], [-62, -40], [-65, -45], [-68, -52], [-72, -50], [-74, -42], [-72, -30], [-71, -18], [-76, -14], [-81, -6], [-80, -2], [-77, 4]],
  // アフリカ
  [[-17, 21], [-13, 28], [-9, 32], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [34, 28], [43, 12], [51, 12], [51, 10], [44, 2], [40, -3], [40, -10], [35, -24], [32, -29], [27, -34], [19, -35], [15, -27], [12, -17], [13, -8], [9, -1], [9, 4], [4, 6], [-4, 5], [-8, 4], [-13, 8], [-17, 14]],
  // マダガスカル
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // ユーラシア(表示範囲の部分)
  [[-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 55], [20, 58], [60, 58], [100, 58], [140, 58], [141, 53], [135, 44], [130, 42], [129, 35], [127, 38], [126, 35], [122, 40], [121, 37], [122, 31], [120, 26], [115, 22], [110, 21], [108, 17], [109, 12], [105, 9], [100, 13], [100, 8], [104, 1], [101, 3], [98, 8], [98, 16], [94, 18], [92, 22], [87, 22], [80, 15], [77, 8], [73, 17], [72, 21], [67, 24], [62, 25], [57, 26], [56, 24], [59, 22], [52, 16], [45, 13], [43, 13], [39, 21], [35, 28], [34, 31], [36, 36], [30, 36], [27, 37], [26, 40], [19, 42], [13, 45], [16, 41], [16, 38], [12, 42], [8, 44], [3, 43], [-1, 37]],
  // イギリス
  [[-5, 50], [1, 51], [-2, 57], [-5, 58], [-6, 55]],
  // 日本
  [[130, 31], [132, 34], [135, 33.5], [140, 35], [141, 38], [142, 40], [140, 41], [139, 38], [137, 37], [133, 35.5], [130, 34]],
  [[140, 42], [145, 43], [143, 45.5], [141, 45]],
  // 東南アジアの島々
  [[95, 5], [98, 4], [104, -2], [106, -6], [102, -4], [96, 2]],
  [[109, 2], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[105, -5.5], [114, -6.5], [115, -8.8], [105, -7.5]],
  [[119, -5], [121, 1], [125, 1.5], [121, -1], [123, -5.5]],
  [[131, -1], [141, -2.5], [150, -10], [141, -9.5], [137, -5]],
  [[120, 18], [122, 18.5], [124, 12], [126, 7], [122, 7], [120, 14]],
  // オーストラリア
  [[114, -22], [122, -18], [129, -15], [136, -12], [137, -16], [142, -11], [146, -19], [153, -25], [150, -37], [141, -38], [135, -35], [131, -31], [115, -34], [113, -26]],
];

function inside(lon: number, lat: number, poly: Poly): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// 陸地の点(2.5度ごと)。モジュールを読み込んだときに一度だけ計算する
const STEP = 2.5;
const DOTS: { x: number; y: number; belt: boolean }[] = [];
for (let lat = 50; lat >= -40; lat -= STEP) {
  for (let lon = X0 + 1; lon <= X1; lon += STEP) {
    if (LAND.some((poly) => inside(lon, lat, poly))) DOTS.push({ x: lon, y: -lat, belt: Math.abs(lat) <= 25 });
  }
}

const pt = (lon: number, latDeg: number) => ({ x: lon, y: -latDeg });

function route(from: Place, i: number): string {
  const a = pt(from.lon, from.latDeg);
  const b = pt(CUP.lon, CUP.latDeg);
  // 北へふくらむ弧(産地ごとに少しずつ高さを変える)
  const cx = (a.x + b.x) / 2 - 4;
  const cy = Math.min(a.y, b.y) - 10 - i * 3;
  return `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`;
}

const JP_FONT = "var(--font-noto-sans-jp), sans-serif";
const LABEL = { fontFamily: JP_FONT, fontWeight: 700, stroke: "#fbf8f1", strokeWidth: 1.6, paintOrder: "stroke" } as const;
// 図は画面幅に合わせて縮むため、狭い画面では文字を大きめにする(SVG の文字は CSS の font-size が優先される)
const LABEL_SIZE = "text-[7.6px] sm:text-[5.4px]";

export function HeroVisual() {
  const cup = pt(CUP.lon, CUP.latDeg);

  return (
    <figure className="relative flex flex-col overflow-hidden rounded-card border border-coffee/20 bg-paper shadow-[0_1px_0_rgba(58,37,25,0.06),0_24px_48px_-32px_rgba(58,37,25,0.35)]">
      {/* 図版の見出し */}
      <div className="flex flex-col gap-1.5 border-b border-coffee/15 px-5 py-4">
        <span className="font-mono text-[0.6rem] tracking-[0.2em] text-ink-muted uppercase">Plate 01 — The Coffee Belt</span>
        <span className="heading-serif text-lg text-coffee">コーヒーベルト ― 珈琲が育つ地域</span>
        <span className="text-xs leading-relaxed text-ink-muted">
          珈琲の木は、赤道をはさむ北緯25°〜南緯25°の帯でおもに育ちます。主な産地から、日本で飲む一杯までの道のりを描きました。
        </span>
      </div>

      <div className="px-2 pt-3 pb-1">
        <svg
          viewBox={`${X0} ${Y0} ${X1 - X0} ${Y1 - Y0}`}
          role="img"
          aria-label="世界地図。赤道をはさむ北緯25度から南緯25度の帯がコーヒーベルトとして色分けされ、コロンビア・ブラジル・エチオピア・インドネシアから日本へ向かう線が引かれている"
          className="h-auto w-full"
        >
          {/* コーヒーベルト */}
          <rect x={X0} y={-25} width={X1 - X0} height={50} fill="#f2ddd1" opacity="0.6" />
          <line x1={X0} x2={X1} y1={-25} y2={-25} stroke="#b4532e" strokeOpacity="0.6" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
          <line x1={X0} x2={X1} y1={25} y2={25} stroke="#b4532e" strokeOpacity="0.6" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
          {/* 赤道 */}
          <line x1={X0} x2={X1} y1={0} y2={0} stroke="#3a2519" strokeOpacity="0.3" strokeWidth="0.35" />

          {/* 陸地 */}
          {DOTS.map((d) => (
            <circle key={`${d.x},${d.y}`} cx={d.x} cy={d.y} r="0.72" fill={d.belt ? "#b4532e" : "#3a2519"} fillOpacity={d.belt ? 0.42 : 0.2} />
          ))}

          {/* 緯度の注記 */}
          <g fontFamily={JP_FONT} fill="#6b5a4d" className="text-[5px] sm:text-[3.6px]">
            <text x={X0 + 2} y={-26.6}>北緯25°</text>
            <text x={X0 + 2} y={-1.4}>赤道</text>
            <text x={X0 + 2} y={29}>南緯25°</text>
          </g>
          <text x={X1 - 2} y={21.5} textAnchor="end" fill="#b4532e" letterSpacing="0.4" className="text-[6px] sm:text-[4.4px]" {...LABEL}>
            コーヒーベルト
          </text>

          {/* 道のり */}
          {ORIGINS.map((o, i) => (
            <path
              key={o.name}
              d={route(o, i)}
              pathLength={1}
              fill="none"
              stroke="#3a2519"
              strokeOpacity="0.6"
              strokeWidth="0.7"
              strokeLinecap="round"
              className="animate-draw"
              style={{ animationDelay: `${0.5 + i * 0.25}s` }}
            />
          ))}

          {/* 産地 */}
          {ORIGINS.map((o) => {
            const p = pt(o.lon, o.latDeg);
            return (
              <g key={o.name}>
                <circle cx={p.x} cy={p.y} r="2.4" fill="#fbf8f1" stroke="#3a2519" strokeWidth="0.8" />
                <circle cx={p.x} cy={p.y} r="1" fill="#3a2519" />
                <text x={p.x} y={p.y + 8.5} textAnchor="middle" fill="#3a2519" className={LABEL_SIZE} {...LABEL}>
                  {o.name}
                </text>
              </g>
            );
          })}

          {/* あなたの一杯(日本) */}
          <g>
            <circle cx={cup.x} cy={cup.y} r="2.6" fill="#b4532e" className="animate-ping-slow" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
            <circle cx={cup.x} cy={cup.y} r="2.6" fill="#b4532e" stroke="#fbf8f1" strokeWidth="0.8" />
            <text x={cup.x - 4} y={cup.y - 6} textAnchor="end" fill="#b4532e" className={LABEL_SIZE} {...LABEL}>
              日本・あなたの一杯
            </text>
          </g>
        </svg>
      </div>

      {/* 凡例 */}
      <figcaption className="flex flex-col border-t border-coffee/15">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 px-5 py-3 text-[0.7rem] text-ink-muted">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-5 border-y border-dashed border-terracotta/70 bg-terracotta-soft" />
            コーヒーベルト
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-coffee bg-paper" />
            主な産地
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-px w-5 bg-coffee/60" />
            日本への道のり
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-terracotta" />
            あなたの一杯
          </li>
        </ul>
        <ol className="grid grid-cols-2 border-t border-coffee/10 sm:grid-cols-4">
          {ORIGINS.map((o, i) => (
            <li
              key={o.name}
              className={`flex flex-col gap-0.5 px-4 py-3 ${i > 0 ? "sm:border-l" : ""} ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t sm:border-t-0" : ""} border-coffee/10`}
            >
              <span className="text-xs text-coffee">
                <span className="mr-1.5 font-mono text-[0.6rem] text-terracotta">{String(i + 1).padStart(2, "0")}</span>
                {o.name}
              </span>
              <span className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-muted">{o.lat}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
