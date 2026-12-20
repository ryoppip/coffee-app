/**
 * ヒーローのビジュアル:真上から見た一杯の珈琲。
 * 写真素材が用意できたら next/image の写真に差し替える想定(README 参照)。
 */
export function HeroVisual() {
  return (
    <div
      role="img"
      aria-label="真上から見た、湯気の立つ一杯の珈琲"
      className="relative aspect-[4/5] w-full overflow-hidden rounded-card bg-cream md:aspect-square"
    >
      {/* 窓から差し込むような柔らかな光 */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 15% 10%, rgba(255,253,249,0.95) 0%, rgba(243,236,225,0.4) 45%, rgba(201,179,150,0.35) 100%)",
        }}
      />
      {/* 木のテーブルを思わせる淡い木目 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(100deg, #4b3427 0px, #4b3427 1px, transparent 1px, transparent 22px)",
        }}
      />

      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-square w-[72%]">
          {/* ソーサー */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: "radial-gradient(circle at 40% 35%, #fffdf9 0%, #efe6d8 60%, #e2d4bf 100%)",
              boxShadow: "18px 24px 50px rgba(75,52,39,0.16)",
            }}
          />
          <div className="absolute inset-[16%] rounded-full border border-beige/80" />
          {/* カップの取っ手 */}
          <div
            className="absolute top-1/2 right-[3%] h-[9%] w-[16%] -translate-y-1/2 rounded-full"
            style={{
              background: "linear-gradient(180deg, #fffdf9, #e9dfcf)",
              boxShadow: "6px 6px 14px rgba(75,52,39,0.15)",
            }}
          />
          {/* カップ */}
          <div
            className="absolute inset-[19%] rounded-full"
            style={{
              background: "radial-gradient(circle at 38% 32%, #ffffff 0%, #f6f0e6 70%, #e6dccb 100%)",
              boxShadow: "10px 14px 30px rgba(75,52,39,0.2)",
            }}
          />
          {/* 珈琲とクレマ */}
          <div
            className="absolute inset-[25%] rounded-full"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, #2f2019 0%, #3b281e 55%, #6a4a35 82%, #8a6a55 92%, #b0927a 100%)",
              boxShadow: "inset 0 4px 14px rgba(0,0,0,0.35)",
            }}
          />
          {/* 液面の光の映り込み */}
          <div
            className="absolute top-[33%] left-[36%] h-[7%] w-[16%] -rotate-[30deg] rounded-full"
            style={{ background: "radial-gradient(ellipse, rgba(255,253,249,0.45), transparent 70%)" }}
          />
        </div>
      </div>

      {/* 湯気 */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="absolute inset-0 h-full w-full text-paper"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
      >
        <path
          className="animate-steam"
          strokeWidth="5"
          d="M92 112 C 80 92, 108 82, 94 60 S 104 34, 96 18"
          style={{ filter: "blur(3px)" }}
        />
        <path
          className="animate-steam"
          strokeWidth="4"
          d="M112 116 C 124 96, 98 84, 114 64 S 104 40, 116 24"
          style={{ filter: "blur(4px)", animationDelay: "-3.5s" }}
        />
      </svg>

      <p
        aria-hidden="true"
        className="heading-serif absolute top-8 right-7 text-sm tracking-[0.8em] text-coffee-soft"
        style={{ writingMode: "vertical-rl" }}
      >
        ひととき
      </p>
    </div>
  );
}
