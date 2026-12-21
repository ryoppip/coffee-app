import { LEVELS } from "@/lib/content/labels";

export function LevelBadge({ level }: { level: number }) {
  const info = LEVELS.find((l) => l.value === level);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[0.7rem] tracking-[0.1em] text-ink-muted">
      <span aria-hidden="true" className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`h-1 w-1 rounded-full ${n <= level ? "bg-olive" : "bg-beige"}`} />
        ))}
      </span>
      <span>{info ? `${info.label}` : `LEVEL ${level}`}</span>
      <span className="sr-only">(レベル {level} / 5)</span>
    </span>
  );
}
