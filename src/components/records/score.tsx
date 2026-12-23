/** 5段階評価の入力(未評価も選べる) */
export function ScoreInput({ name, label, defaultValue, error }: { name: string; label: string; defaultValue: string; error?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm tracking-[0.08em]">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {["1", "2", "3", "4", "5"].map((v) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={name} value={v} defaultChecked={defaultValue === v} className="peer sr-only" />
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-line bg-paper font-display text-lg text-ink-muted transition-colors peer-checked:border-coffee peer-checked:bg-coffee peer-checked:text-ivory peer-focus-visible:outline-2 peer-focus-visible:outline-terracotta hover:border-coffee">
              {v}
            </span>
          </label>
        ))}
        <label className="cursor-pointer">
          <input type="radio" name={name} value="" defaultChecked={defaultValue === ""} className="peer sr-only" />
          <span className="flex h-10 items-center justify-center rounded-md border border-dashed border-line px-3 text-xs text-ink-muted transition-colors peer-checked:border-coffee-soft peer-checked:text-coffee peer-focus-visible:outline-2 peer-focus-visible:outline-terracotta">
            未評価
          </span>
        </label>
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </fieldset>
  );
}

/** 5段階評価の表示(目盛り5つ) */
export function ScoreMeter({ value, label, size = "md" }: { value: number | null; label: string; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`shrink-0 text-ink-muted ${size === "sm" ? "w-10 text-xs" : "w-14 text-sm"}`}>{label}</span>
      <span role="img" aria-label={value ? `${label} 5段階中 ${value}` : `${label} 未評価`} className="flex flex-1 gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`${size === "sm" ? "h-1.5" : "h-2"} flex-1 rounded-full ${value !== null && i <= value ? "bg-terracotta" : "bg-cream"}`}
          />
        ))}
      </span>
      <span className={`w-5 text-right font-display text-coffee ${size === "sm" ? "text-sm" : "text-base"}`}>{value ?? "—"}</span>
    </div>
  );
}

/** 総合評価(★ではなく数字と目盛りで表す) */
export function OverallBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="font-mono text-[0.62rem] tracking-[0.16em] text-ink-muted uppercase">未評価</span>;
  return (
    <span className="inline-flex items-baseline gap-1 text-coffee" aria-label={`総合評価 5段階中 ${value}`}>
      <span className="font-display text-2xl leading-none">{value}</span>
      <span className="font-mono text-[0.6rem] text-ink-muted">/5</span>
    </span>
  );
}
