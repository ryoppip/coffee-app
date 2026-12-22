import Link from "next/link";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  /** 下に小さなタグラインを添える */
  withTagline?: boolean;
  /** ロゴをホームへのリンクにする */
  asLink?: boolean;
  /** 暗い背景の上に置く */
  inverted?: boolean;
  className?: string;
};

const SIZE = {
  sm: { mark: "h-8 w-8", word: "text-[1.35rem]", gap: "gap-2.5" },
  md: { mark: "h-11 w-11", word: "text-[1.9rem]", gap: "gap-3" },
  lg: { mark: "h-16 w-16 md:h-20 md:w-20", word: "text-[2.6rem] md:text-[3.4rem]", gap: "gap-4" },
} as const;

/**
 * 道のマーク:方位の円の中を、一本の道が曲がりながら目的地(テラコッタの点)へ向かう。
 * 産地から一杯までの道のりを表す。
 */
export function RoadMark({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  const ink = inverted ? "#f3eee3" : "#3a2519";
  const paper = inverted ? "#1e140e" : "#f3eee3";
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="22.5" fill="none" stroke={ink} strokeWidth="1.5" />
      <path d="M24 1.5v3.5M24 43v3.5M1.5 24h3.5M43 24h3.5" stroke={ink} strokeWidth="1.5" />
      <path d="M13 40c0-8 6-10 11-13s10-6 10-13" fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M13 40c0-8 6-10 11-13s10-6 10-13" fill="none" stroke={paper} strokeWidth="1.2" strokeDasharray="2.4 2.6" strokeLinecap="round" />
      <circle cx="34" cy="11" r="4.2" fill="#b4532e" stroke={paper} strokeWidth="1.4" />
    </svg>
  );
}

/** COFFEE ROADS ロゴ */
export function Logo({ size = "md", withTagline = false, asLink = false, inverted = false, className = "" }: LogoProps) {
  const s = SIZE[size];
  const mark = (
    <span className={`inline-flex items-center ${s.gap} ${className}`}>
      <RoadMark className={`${s.mark} shrink-0`} inverted={inverted} />
      <span className="flex flex-col">
        <span className={`heading-display leading-none tracking-[0.04em] ${inverted ? "text-ivory" : "text-coffee"} ${s.word}`}>
          Coffee<span aria-hidden="true" className="text-terracotta">·</span><span className="sr-only"> </span>Roads
        </span>
        {withTagline ? (
          <span className={`mt-1.5 font-mono text-[0.6rem] tracking-[0.22em] uppercase ${inverted ? "text-beige" : "text-ink-muted"}`}>
            Every cup has a road
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!asLink) return mark;
  return (
    <Link href="/" aria-label="COFFEE ROADS ホームへ" className="inline-flex">
      {mark}
    </Link>
  );
}
