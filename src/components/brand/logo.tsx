import Link from "next/link";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  /** かな表記「ひととき」を添える */
  withKana?: boolean;
  /** ロゴをホームへのリンクにする */
  asLink?: boolean;
  className?: string;
};

// 字間(--logo-track)と同じ幅の負のマージンを右に入れ、末尾の余白を打ち消して中央を揃える
const SIZE = {
  sm: "text-xl [--logo-track:0.32em]",
  md: "text-2xl [--logo-track:0.36em]",
  lg: "text-[2.4rem] [--logo-track:0.3em] sm:text-6xl sm:[--logo-track:0.4em] md:text-7xl",
} as const;

/** HITOTOKI ロゴ。図案は加えず、文字そのものの佇まいで見せる。 */
export function Logo({ size = "md", withKana = false, asLink = false, className = "" }: LogoProps) {
  const mark = (
    <span className={`inline-flex flex-col items-center leading-none ${className}`}>
      <span
        className={`font-display font-medium text-coffee tracking-(--logo-track) -mr-(--logo-track) ${SIZE[size]}`}
      >
        HITOTOKI
      </span>
      {withKana ? (
        <span className="heading-serif mt-3 text-[0.7rem] tracking-[0.6em] text-ink-muted">ひととき</span>
      ) : null}
    </span>
  );

  if (!asLink) return mark;
  return (
    <Link href="/" aria-label="HITOTOKI ホームへ" className="inline-flex">
      {mark}
    </Link>
  );
}
