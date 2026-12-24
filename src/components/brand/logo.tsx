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
 * 珈琲豆のマーク:斜めに置いた一粒の豆。中央の溝(センターカット)を、産地から一杯へ続く曲がった道に見立てる。
 */
export function BeanMark({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  const bean = inverted ? "#f3eee3" : "#3a2519";
  const crease = inverted ? "#1e140e" : "#f3eee3";
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <g transform="rotate(38 24 24)">
        <ellipse cx="24" cy="24" rx="14" ry="20.5" fill={bean} />
        <path d="M24.6 5.2C17.2 13.4 31 22.6 24 30.6c-3.2 3.7-2.6 8.6.2 12.4" fill="none" stroke={crease} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <circle cx="39.5" cy="8.5" r="3.4" fill="#b4532e" />
    </svg>
  );
}

/** COFFEE ROADS ロゴ */
export function Logo({ size = "md", withTagline = false, asLink = false, inverted = false, className = "" }: LogoProps) {
  const s = SIZE[size];
  const mark = (
    <span className={`inline-flex items-center ${s.gap} ${className}`}>
      <BeanMark className={`${s.mark} shrink-0`} inverted={inverted} />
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
